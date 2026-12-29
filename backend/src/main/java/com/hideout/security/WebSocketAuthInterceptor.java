package com.hideout.security;

import com.hideout.user.User;
import com.hideout.user.UserRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private static final Pattern COUPLE_TOPIC_PATTERN = Pattern.compile("^/topic/couple/([0-9a-fA-F\\-]{36})(/.*)?$");

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final CoupleAuthorizationService coupleAuthService;

    public WebSocketAuthInterceptor(
            JwtService jwtService,
            UserRepository userRepository,
            CoupleAuthorizationService coupleAuthService
    ) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.coupleAuthService = coupleAuthService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String authHeader = accessor.getFirstNativeHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                throw new MessagingException("Missing Authorization header.");
            }
            String token = authHeader.substring(7).trim();
            try {
                Claims claims = jwtService.parseAndValidate(token);
                UUID userId = jwtService.extractUserId(claims);
                UUID sessionId = jwtService.extractSessionId(claims);
                User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                        .orElseThrow(() -> new MessagingException("Account not found."));
                UserPrincipal principal = new UserPrincipal(
                        user.getId(),
                        user.getEmail(),
                        user.getPasswordHash(),
                        user.getAccountRole(),
                        user.getDeletedAt() != null
                );
                accessor.setUser(new UsernamePasswordAuthenticationToken(principal, sessionId, principal.getAuthorities()));
            } catch (JwtException | IllegalArgumentException ex) {
                throw new MessagingException("Invalid or expired authentication token.");
            }
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            if (!(accessor.getUser() instanceof UsernamePasswordAuthenticationToken auth)
                    || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
                throw new MessagingException("Authentication required.");
            }
            String destination = accessor.getDestination();
            if (destination != null) {
                Matcher matcher = COUPLE_TOPIC_PATTERN.matcher(destination);
                if (matcher.matches()) {
                    UUID coupleId = UUID.fromString(matcher.group(1));
                    coupleAuthService.requireCoupleAccess(principal.getId(), coupleId);
                }
            }
        }

        return message;
    }
}
