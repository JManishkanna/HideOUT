package com.hideout.memory;

import com.hideout.security.CoupleAuthorizationService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/memories")
public class MemoryController {
    private final MemoryService memoryService;
    private final CoupleAuthorizationService authService;

    public MemoryController(MemoryService memoryService, CoupleAuthorizationService authService) {
        this.memoryService = memoryService;
        this.authService = authService;
    }

    @GetMapping
    public List<MemoryDtos.MemoryResponse> list() {
        return memoryService.list(authService.currentUserId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MemoryDtos.MemoryResponse create(@Valid @RequestBody MemoryDtos.CreateMemoryRequest request) {
        return memoryService.create(authService.currentUserId(), request);
    }
}
