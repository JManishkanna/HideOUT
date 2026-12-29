package com.hideout.memory;

import com.hideout.common.ApiException;
import com.hideout.couple.CoupleMember;
import com.hideout.security.CoupleAuthorizationService;
import com.hideout.user.User;
import com.hideout.user.UserRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MemoryService {
    private final CoupleAuthorizationService authService;
    private final MemoryRepository memoryRepository;
    private final UserRepository userRepository;

    public MemoryService(CoupleAuthorizationService authService, MemoryRepository memoryRepository,
                         UserRepository userRepository) {
        this.authService = authService;
        this.memoryRepository = memoryRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<MemoryDtos.MemoryResponse> list(UUID userId) {
        CoupleMember member = authService.requireActiveMembership(userId);
        return memoryRepository.findAllByCoupleIdOrderByCreatedAtDesc(member.getCouple().getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public MemoryDtos.MemoryResponse create(UUID userId, MemoryDtos.CreateMemoryRequest request) {
        CoupleMember member = authService.requireActiveMembership(userId);
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User not found."));
        SharedMemory memory = new SharedMemory();
        memory.setCouple(member.getCouple());
        memory.setCreatedBy(user);
        memory.setTitle(request.title().trim());
        memory.setContent(request.content());
        return toResponse(memoryRepository.save(memory));
    }

    private MemoryDtos.MemoryResponse toResponse(SharedMemory memory) {
        return new MemoryDtos.MemoryResponse(memory.getId(), memory.getTitle(), memory.getContent(),
                memory.getMemoryType(), memory.getMediaUrl(), memory.getCreatedAt());
    }
}
