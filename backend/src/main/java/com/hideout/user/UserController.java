package com.hideout.user;

import com.hideout.chat.ChatStorageService;
import com.hideout.security.CoupleAuthorizationService;
import com.hideout.user.UserDtos.DeleteAccountRequest;
import com.hideout.user.UserDtos.PrivacyResponse;
import com.hideout.user.UserDtos.UpdatePrivacyRequest;
import com.hideout.user.UserDtos.UpdateProfileRequest;
import com.hideout.user.UserDtos.UserProfileResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users", description = "Profile, privacy settings, data export, and account deletion")
public class UserController {

    private final UserService userService;
    private final CoupleAuthorizationService authService;
    private final ChatStorageService storageService;

    public UserController(
            UserService userService,
            CoupleAuthorizationService authService,
            ChatStorageService storageService
    ) {
        this.userService = userService;
        this.authService = authService;
        this.storageService = storageService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get current user profile")
    public UserProfileResponse getMe() {
        return userService.getProfile(authService.currentUserId());
    }

    @PatchMapping("/me")
    @Operation(summary = "Update current user profile")
    public UserProfileResponse updateMe(@Valid @RequestBody UpdateProfileRequest request, HttpServletRequest httpRequest) {
        return userService.updateProfile(authService.currentUserId(), request, httpRequest);
    }

    @PostMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserProfileResponse uploadAvatar(
            @RequestParam("file") MultipartFile file,
            HttpServletRequest httpRequest
    ) {
        UUID userId = authService.currentUserId();
        ChatStorageService.StoredAttachment stored = storageService.storeAvatar(file, userId);
        return userService.updateAvatar(userId, stored.url(), httpRequest);
    }

    @GetMapping("/{ownerId}/avatar/{filename}")
    public ResponseEntity<Resource> getAvatar(
            @PathVariable UUID ownerId,
            @PathVariable String filename
    ) {
        userService.requireAvatarAccess(authService.currentUserId(), ownerId, filename);
        Resource image = storageService.loadAvatarAsResource(filename);
        String extension = filename.substring(filename.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        MediaType contentType = switch (extension) {
            case "jpg" -> MediaType.IMAGE_JPEG;
            case "png" -> MediaType.IMAGE_PNG;
            case "gif" -> MediaType.IMAGE_GIF;
            default -> MediaType.parseMediaType("image/webp");
        };
        return ResponseEntity.ok()
                .contentType(contentType)
                .cacheControl(CacheControl.noStore())
                .body(image);
    }

    @GetMapping("/me/privacy")
    @Operation(summary = "Get current user privacy settings")
    public PrivacyResponse getPrivacy() {
        return userService.getPrivacy(authService.currentUserId());
    }

    @PatchMapping("/me/privacy")
    @Operation(summary = "Update current user privacy settings")
    public PrivacyResponse updatePrivacy(@Valid @RequestBody UpdatePrivacyRequest request, HttpServletRequest httpRequest) {
        return userService.updatePrivacy(authService.currentUserId(), request, httpRequest);
    }

    @GetMapping("/me/export")
    @Operation(summary = "Export current user data as JSON")
    public Map<String, Object> exportData(HttpServletRequest httpRequest) {
        return userService.exportUserData(authService.currentUserId(), httpRequest);
    }

    @DeleteMapping("/me")
    @Operation(summary = "Permanently delete current user account")
    public ResponseEntity<Map<String, String>> deleteMe(@Valid @RequestBody DeleteAccountRequest request, HttpServletRequest httpRequest) {
        userService.deleteAccount(authService.currentUserId(), request.currentPassword(), httpRequest);
        return ResponseEntity.ok(Map.of("message", "Your account has been deleted."));
    }
}
