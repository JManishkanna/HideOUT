package com.hideout.chat;

import com.hideout.chat.ChatDtos.ConversationResponse;
import com.hideout.chat.ChatDtos.MessagePageResponse;
import com.hideout.chat.ChatDtos.SendMessageRequest;
import com.hideout.chat.ChatDtos.WallpaperRequest;
import com.hideout.security.CoupleAuthorizationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ResponseStatus;

@RestController
@RequestMapping("/api/v1/chat")
@Tag(name = "Chat", description = "Private couple chat")
public class ChatController {

    private final ChatService chatService;
    private final CoupleAuthorizationService authService;

    public ChatController(ChatService chatService, CoupleAuthorizationService authService) {
        this.chatService = chatService;
        this.authService = authService;
    }

    @GetMapping("/conversation")
    public ConversationResponse getConversation() {
        return chatService.getConversation(authService.currentUserId());
    }

    @PatchMapping("/conversation/wallpaper")
    public ConversationResponse updateWallpaper(@Valid @RequestBody WallpaperRequest request) {
        return chatService.updateWallpaper(authService.currentUserId(), request);
    }

    @GetMapping("/messages")
    public MessagePageResponse getMessages(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return chatService.getMessages(authService.currentUserId(), page, size);
    }

    @PostMapping("/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public ChatDtos.MessageResponse sendMessage(@Valid @RequestBody SendMessageRequest request) {
        return chatService.sendMessage(authService.currentUserId(), request);
    }
}
