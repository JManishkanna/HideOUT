package com.hideout.chat;

import com.hideout.chat.ChatDtos.ConversationResponse;
import com.hideout.chat.ChatDtos.MessagePageResponse;
import com.hideout.chat.ChatDtos.MessageResponse;
import com.hideout.chat.ChatDtos.ReactionResponse;
import com.hideout.chat.ChatDtos.ReplyPreview;
import com.hideout.chat.ChatDtos.SendMessageRequest;
import com.hideout.chat.ChatDtos.WallpaperRequest;
import com.hideout.common.ApiException;
import com.hideout.couple.Couple;
import com.hideout.couple.CoupleMember;
import com.hideout.couple.CoupleMemberRepository;
import com.hideout.couple.CoupleMemberStatus;
import com.hideout.security.CoupleAuthorizationService;
import com.hideout.user.User;
import com.hideout.user.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChatService {

    private static final Set<String> WALLPAPER_PRESETS = Set.of("none", "rose", "starlight", "linen", "ocean");
    private static final Pattern SAFE_IMAGE_DATA = Pattern.compile("^data:image/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$");

    private final CoupleAuthorizationService authService;
    private final CoupleMemberRepository memberRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final MessageReactionRepository reactionRepository;
    private final MessageReadRepository readRepository;
    private final UserRepository userRepository;

    public ChatService(
            CoupleAuthorizationService authService,
            CoupleMemberRepository memberRepository,
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            MessageReactionRepository reactionRepository,
            MessageReadRepository readRepository,
            UserRepository userRepository
    ) {
        this.authService = authService;
        this.memberRepository = memberRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.reactionRepository = reactionRepository;
        this.readRepository = readRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ConversationResponse getConversation(UUID userId) {
        CoupleMember member = requirePairedMembership(userId);
        Conversation conversation = conversationRepository.findByCoupleId(member.getCouple().getId())
                .orElseGet(() -> {
                    Conversation created = new Conversation();
                    created.setCouple(member.getCouple());
                    return conversationRepository.save(created);
                });
        return toConversationResponse(conversation);
    }

    @Transactional
    public ConversationResponse updateWallpaper(UUID userId, WallpaperRequest request) {
        CoupleMember member = requirePairedMembership(userId);
        validateWallpaper(request);
        Conversation conversation = getOrCreateConversation(member.getCouple());
        conversation.setWallpaperPreset(request.wallpaperPreset());
        conversation.setWallpaperCustomUrl(request.wallpaperCustomUrl());
        conversation.setWallpaperDim(request.wallpaperDim());
        return toConversationResponse(conversationRepository.save(conversation));
    }

    @Transactional(readOnly = true)
    public MessagePageResponse getMessages(UUID userId, int page, int size) {
        CoupleMember member = requirePairedMembership(userId);
        if (page < 0 || size < 1 || size > 100) {
            throw ApiException.badRequest("INVALID_PAGE", "Message page must be non-negative and size must be between 1 and 100.");
        }
        Conversation conversation = conversationRepository.findByCoupleId(member.getCouple().getId())
                .orElse(null);
        if (conversation == null) {
            return new MessagePageResponse(List.of(), page, size, false);
        }
        Page<Message> result = messageRepository.findActiveByConversationId(
                conversation.getId(), Instant.now(), PageRequest.of(page, size));
        List<Message> messages = result.getContent();
        return new MessagePageResponse(messages.stream().map(this::toMessageResponse).toList(),
                page, size, result.hasNext());
    }

    @Transactional
    public MessageResponse sendMessage(UUID userId, SendMessageRequest request) {
        CoupleMember member = requirePairedMembership(userId);
        String content = request.content() == null ? "" : request.content().trim();
        if (content.isEmpty()) {
            throw ApiException.badRequest("MESSAGE_EMPTY", "Write a message before sending.");
        }
        Conversation conversation = getOrCreateConversation(member.getCouple());
        User sender = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User not found."));
        Message message = new Message();
        message.setConversation(conversation);
        message.setCoupleId(member.getCouple().getId());
        message.setSender(sender);
        message.setMessageType(MessageType.TEXT);
        message.setContent(content);
        return toMessageResponse(messageRepository.save(message));
    }

    private CoupleMember requirePairedMembership(UUID userId) {
        CoupleMember member = authService.requireActiveMembership(userId);
        if (memberRepository.countByCoupleIdAndStatus(member.getCouple().getId(), CoupleMemberStatus.ACTIVE) < 2) {
            throw ApiException.conflict("PARTNER_NOT_CONNECTED", "Chat is available after your partner joins your private space.");
        }
        return member;
    }

    private Conversation getOrCreateConversation(Couple couple) {
        return conversationRepository.findByCoupleId(couple.getId()).orElseGet(() -> {
            Conversation conversation = new Conversation();
            conversation.setCouple(couple);
            return conversationRepository.save(conversation);
        });
    }

    private void validateWallpaper(WallpaperRequest request) {
        if (!WALLPAPER_PRESETS.contains(request.wallpaperPreset())) {
            throw ApiException.badRequest("INVALID_WALLPAPER_PRESET", "Choose one of the supported chat wallpaper presets.");
        }
        String customUrl = request.wallpaperCustomUrl();
        if (customUrl == null || customUrl.isBlank()) {
            return;
        }
        if (customUrl.length() > 2_500_000
                || !(customUrl.startsWith("https://") || SAFE_IMAGE_DATA.matcher(customUrl).matches())) {
            throw ApiException.badRequest("INVALID_WALLPAPER_URL", "Use an HTTPS image URL or a supported embedded image.");
        }
    }

    private ConversationResponse toConversationResponse(Conversation conversation) {
        List<MessageResponse> pinned = messageRepository.findPinnedByConversationId(conversation.getId(), Instant.now())
                .stream().map(this::toMessageResponse).toList();
        return new ConversationResponse(conversation.getId(), conversation.getCouple().getId(),
                conversation.getDisappearingSeconds(), conversation.getWallpaperPreset(),
                conversation.getWallpaperCustomUrl(), conversation.getWallpaperDim(), pinned);
    }

    private MessageResponse toMessageResponse(Message message) {
        Message reply = message.getReplyToMessageId() == null
                ? null
                : messageRepository.findByIdAndCoupleId(message.getReplyToMessageId(), message.getCoupleId()).orElse(null);
        ReplyPreview preview = reply == null ? null : new ReplyPreview(reply.getId(),
                reply.getSender().getDisplayName(), reply.getContent(), reply.getMessageType());
        return new MessageResponse(message.getId(), message.getSender().getId(),
                message.getSender().getDisplayName(), message.getSender().getAvatarUrl(),
                message.getMessageType(), message.getContent(), message.getAttachmentUrl(),
                message.getAttachmentName(), message.getAttachmentMime(), message.isPinned(),
                preview, reactionRepository.findAllByMessageId(message.getId()).stream()
                .map(reaction -> new ReactionResponse(reaction.getUserId(), reaction.getEmoji())).toList(),
                readRepository.findAllByMessageIdIn(List.of(message.getId())).stream()
                .map(MessageRead::getUserId).toList(), message.getEditedAt(), message.getExpiresAt(), message.getCreatedAt());
    }
}
