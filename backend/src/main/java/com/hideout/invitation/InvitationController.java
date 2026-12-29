package com.hideout.invitation;

import com.hideout.couple.CoupleDtos.CoupleSpaceResponse;
import com.hideout.invitation.InvitationDtos.AcceptInvitationRequest;
import com.hideout.invitation.InvitationDtos.CreateInvitationRequest;
import com.hideout.invitation.InvitationDtos.CreatedInvitationResponse;
import com.hideout.invitation.InvitationDtos.InvitationResponse;
import com.hideout.invitation.InvitationDtos.InvitationValidationResponse;
import com.hideout.security.CoupleAuthorizationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/invitations")
@Tag(name = "Invitations", description = "Single-use expiring private couple invitations")
public class InvitationController {

    private final InvitationService invitationService;
    private final CoupleAuthorizationService authService;

    public InvitationController(InvitationService invitationService, CoupleAuthorizationService authService) {
        this.invitationService = invitationService;
        this.authService = authService;
    }

    @PostMapping
    @Operation(summary = "Generate a single-use expiring invitation token")
    public ResponseEntity<CreatedInvitationResponse> createInvitation(
            @Valid @RequestBody(required = false) CreateInvitationRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(invitationService.createInvitation(authService.currentUserId(), request, httpRequest));
    }

    @GetMapping
    @Operation(summary = "List invitations for the authenticated user's couple space")
    public List<InvitationResponse> listInvitations() {
        return invitationService.listInvitations(authService.currentUserId());
    }

    @DeleteMapping("/{invitationId}")
    @Operation(summary = "Revoke a pending invitation")
    public ResponseEntity<Map<String, String>> revokeInvitation(
            @PathVariable UUID invitationId,
            HttpServletRequest httpRequest
    ) {
        invitationService.revokeInvitation(authService.currentUserId(), invitationId, httpRequest);
        return ResponseEntity.ok(Map.of("message", "Invitation revoked."));
    }

    @GetMapping("/validate/{token}")
    @Operation(summary = "Publicly validate an invitation token")
    public InvitationValidationResponse validateToken(@PathVariable String token) {
        return invitationService.validateToken(token);
    }

    @PostMapping("/accept")
    @Operation(summary = "Accept an invitation and connect to a private couple space")
    public CoupleSpaceResponse acceptInvitation(
            @Valid @RequestBody AcceptInvitationRequest request,
            HttpServletRequest httpRequest
    ) {
        return invitationService.acceptInvitation(authService.currentUserId(), request.token(), httpRequest);
    }
}
