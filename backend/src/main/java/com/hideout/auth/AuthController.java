package com.hideout.auth;

import com.hideout.auth.AuthDtos.AuthPayload;
import com.hideout.auth.AuthDtos.ChangePasswordRequest;
import com.hideout.auth.AuthDtos.ForgotPasswordRequest;
import com.hideout.auth.AuthDtos.IssuedAuthResult;
import com.hideout.auth.AuthDtos.LoginRequest;
import com.hideout.auth.AuthDtos.RefreshRequest;
import com.hideout.auth.AuthDtos.RegisterRequest;
import com.hideout.auth.AuthDtos.ResetPasswordRequest;
import com.hideout.auth.AuthDtos.SessionResponse;
import com.hideout.config.AppProperties;
import com.hideout.security.CoupleAuthorizationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Registration, JWT login, refresh-token rotation, password recovery, and sessions")
public class AuthController {

    public static final String REFRESH_COOKIE_NAME = "hideout_refresh";

    private final AuthService authService;
    private final CoupleAuthorizationService coupleAuthService;
    private final AppProperties appProperties;

    public AuthController(
            AuthService authService,
            CoupleAuthorizationService coupleAuthService,
            AppProperties appProperties
    ) {
        this.authService = authService;
        this.coupleAuthService = coupleAuthService;
        this.appProperties = appProperties;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new account (creates a private space or joins via invitation token)")
    public ResponseEntity<AuthPayload> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        IssuedAuthResult result = authService.register(request, httpRequest);
        writeRefreshCookie(httpResponse, result.rawRefreshToken(), appProperties.getJwt().getRefreshExpirationSeconds());
        return ResponseEntity.status(HttpStatus.CREATED).body(result.payload());
    }

    @PostMapping("/login")
    @Operation(summary = "Sign in and obtain a JWT access token + rotated refresh cookie")
    public AuthPayload login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        IssuedAuthResult result = authService.login(request, httpRequest);
        writeRefreshCookie(httpResponse, result.rawRefreshToken(), appProperties.getJwt().getRefreshExpirationSeconds());
        return result.payload();
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate refresh token and issue a new JWT access token")
    public AuthPayload refresh(
            @RequestBody(required = false) RefreshRequest body,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String rawToken = extractRefreshToken(httpRequest, body);
        IssuedAuthResult result = authService.refresh(rawToken, httpRequest);
        writeRefreshCookie(httpResponse, result.rawRefreshToken(), appProperties.getJwt().getRefreshExpirationSeconds());
        return result.payload();
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke current session and clear refresh cookie")
    public ResponseEntity<Map<String, String>> logout(
            @RequestBody(required = false) RefreshRequest body,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        UUID userId = null;
        try {
            userId = coupleAuthService.currentUserId();
        } catch (Exception ignored) {
            // Logout allowed even if access token has expired
        }
        String rawToken = extractRefreshToken(httpRequest, body);
        authService.logout(rawToken, userId, httpRequest);
        clearRefreshCookie(httpResponse);
        return ResponseEntity.ok(Map.of("message", "Signed out successfully."));
    }

    @PostMapping("/logout-all")
    @Operation(summary = "Revoke all active device sessions")
    public ResponseEntity<Map<String, String>> logoutAll(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        authService.logoutAll(coupleAuthService.currentUserId(), httpRequest);
        clearRefreshCookie(httpResponse);
        return ResponseEntity.ok(Map.of("message", "Signed out from all devices."));
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request a password reset token")
    public Map<String, Object> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request, HttpServletRequest httpRequest) {
        return authService.forgotPassword(request.email(), httpRequest);
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password using a single-use token")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        authService.resetPassword(request, httpRequest);
        return ResponseEntity.ok(Map.of("message", "Password updated. Please sign in with your new password."));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Change password for authenticated user")
    public ResponseEntity<Map<String, String>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        authService.changePassword(coupleAuthService.currentUserId(), request, httpRequest);
        clearRefreshCookie(httpResponse);
        return ResponseEntity.ok(Map.of("message", "Password changed. Please sign in again."));
    }

    @GetMapping("/sessions")
    @Operation(summary = "List active device sessions")
    public List<SessionResponse> listSessions() {
        return authService.listActiveSessions(
                coupleAuthService.currentUserId(),
                coupleAuthService.currentSessionId()
        );
    }

    @DeleteMapping("/sessions/{sessionId}")
    @Operation(summary = "Revoke a specific device session")
    public ResponseEntity<Map<String, String>> revokeSession(
            @PathVariable UUID sessionId,
            HttpServletRequest httpRequest
    ) {
        authService.revokeSession(coupleAuthService.currentUserId(), sessionId, httpRequest);
        return ResponseEntity.ok(Map.of("message", "Session revoked."));
    }

    private String extractRefreshToken(HttpServletRequest request, RefreshRequest body) {
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if (REFRESH_COOKIE_NAME.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                    return cookie.getValue();
                }
            }
        }
        return body != null ? body.refreshToken() : null;
    }

    private void writeRefreshCookie(HttpServletResponse response, String token, long maxAgeSeconds) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, token)
                .httpOnly(true)
                .secure(appProperties.isCookieSecure())
                .sameSite(appProperties.getCookieSameSite())
                .path("/api/v1/auth")
                .maxAge(Duration.ofSeconds(maxAgeSeconds))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(appProperties.isCookieSecure())
                .sameSite(appProperties.getCookieSameSite())
                .path("/api/v1/auth")
                .maxAge(Duration.ZERO)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
