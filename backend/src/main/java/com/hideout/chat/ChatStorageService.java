package com.hideout.chat;

import com.hideout.common.ApiException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.UUID;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ChatStorageService {

    private static final long MAX_BYTES = 10L * 1024L * 1024L;
    private static final Map<String, String> ALLOWED_MIME_EXTENSIONS = Map.ofEntries(
            Map.entry("image/jpeg", ".jpg"),
            Map.entry("image/png", ".png"),
            Map.entry("image/webp", ".webp"),
            Map.entry("image/gif", ".gif"),
            Map.entry("video/mp4", ".mp4"),
            Map.entry("video/webm", ".webm"),
            Map.entry("audio/webm", ".webm"),
            Map.entry("audio/ogg", ".ogg"),
            Map.entry("audio/mpeg", ".mp3"),
            Map.entry("audio/wav", ".wav")
    );

    private final Path rootDir = Paths.get("data", "uploads").toAbsolutePath().normalize();

    public StoredAttachment store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("FILE_EMPTY", "Please choose a non-empty file to upload.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw ApiException.badRequest("FILE_TOO_LARGE", "Attachments must be 10 MB or smaller.");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        String extension = ALLOWED_MIME_EXTENSIONS.get(contentType);
        if (extension == null) {
            throw ApiException.badRequest("FILE_TYPE_NOT_ALLOWED", "Only image, MP4/WebM video, and audio attachments are supported.");
        }

        try {
            Files.createDirectories(rootDir);
            String safeFilename = UUID.randomUUID() + extension;
            Path target = rootDir.resolve(safeFilename).normalize();
            if (!target.startsWith(rootDir)) {
                throw ApiException.badRequest("INVALID_PATH", "Invalid attachment path.");
            }
            file.transferTo(target);

            MessageType messageType = contentType.startsWith("video/")
                    ? MessageType.VIDEO
                    : contentType.startsWith("audio/")
                            ? MessageType.AUDIO
                            : MessageType.IMAGE;

            String originalName = file.getOriginalFilename() != null
                    ? file.getOriginalFilename().replaceAll("[\\r\\n\\\\/]+", "_").trim()
                    : safeFilename;
            if (originalName.length() > 180) {
                originalName = originalName.substring(0, 180);
            }

            return new StoredAttachment(
                    "/api/v1/chat/attachments/" + safeFilename,
                    originalName,
                    contentType,
                    messageType
            );
        } catch (IOException ex) {
            throw ApiException.badRequest("FILE_STORE_FAILED", "Could not save attachment.");
        }
    }

    public StoredAttachment storeAvatar(MultipartFile file, UUID userId) {
        String contentType = file != null && file.getContentType() != null
                ? file.getContentType().toLowerCase()
                : "";
        if (!contentType.startsWith("image/")) {
            throw ApiException.badRequest("AVATAR_TYPE_NOT_ALLOWED", "Profile photos must be an image.");
        }
        StoredAttachment stored = store(file);
        String filename = stored.url().substring(stored.url().lastIndexOf('/') + 1);
        return new StoredAttachment(
                "/api/v1/users/" + userId + "/avatar/" + filename,
                stored.originalName(),
                stored.mimeType(),
                stored.messageType()
        );
    }

    public Resource loadAvatarAsResource(String filename) {
        if (filename == null || !filename.matches("^[0-9a-fA-F\\-]+\\.(jpg|png|webp|gif)$")) {
            throw ApiException.badRequest("INVALID_FILENAME", "Invalid avatar identifier.");
        }
        return loadAsResource(filename);
    }

    public Resource loadAsResource(String filename) {
        if (filename == null || !filename.matches("^[0-9a-fA-F\\-]+\\.(jpg|png|webp|gif|mp4|webm|ogg|mp3|wav)$")) {
            throw ApiException.badRequest("INVALID_FILENAME", "Invalid attachment identifier.");
        }
        try {
            Path target = rootDir.resolve(filename).normalize();
            if (!target.startsWith(rootDir) || !Files.exists(target)) {
                throw ApiException.notFound("ATTACHMENT_NOT_FOUND", "Attachment not found.");
            }
            return new UrlResource(target.toUri());
        } catch (IOException ex) {
            throw ApiException.notFound("ATTACHMENT_NOT_FOUND", "Attachment not found.");
        }
    }

    public record StoredAttachment(
            String url,
            String originalName,
            String mimeType,
            MessageType messageType
    ) {
    }
}
