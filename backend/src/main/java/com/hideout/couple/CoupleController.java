package com.hideout.couple;

import com.hideout.couple.CoupleDtos.CoupleSpaceResponse;
import com.hideout.couple.CoupleDtos.CreateCoupleRequest;
import com.hideout.couple.CoupleDtos.UpdateCoupleRequest;
import com.hideout.security.CoupleAuthorizationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/couples")
@Tag(name = "Couples", description = "Private two-member space management")
public class CoupleController {

    private final CoupleService coupleService;
    private final CoupleAuthorizationService authService;

    public CoupleController(CoupleService coupleService, CoupleAuthorizationService authService) {
        this.coupleService = coupleService;
        this.authService = authService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get the authenticated user's private couple space")
    public ResponseEntity<?> getMyCouple() {
        return coupleService.getMyCouple(authService.currentUserId())
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(Map.of("hasCouple", false)));
    }

    @PostMapping
    @Operation(summary = "Create a new private couple space")
    public ResponseEntity<CoupleSpaceResponse> createCouple(
            @Valid @RequestBody CreateCoupleRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(coupleService.createSpace(authService.currentUserId(), request, httpRequest));
    }

    @PatchMapping("/me")
    @Operation(summary = "Update private couple space metadata")
    public CoupleSpaceResponse updateCouple(
            @Valid @RequestBody UpdateCoupleRequest request,
            HttpServletRequest httpRequest
    ) {
        return coupleService.updateMyCouple(authService.currentUserId(), request, httpRequest);
    }
}
