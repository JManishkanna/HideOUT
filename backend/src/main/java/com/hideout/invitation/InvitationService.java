package com.hideout.invitation;

import com.hideout.common.ApiException;
import com.hideout.common.AuditService;
import com.hideout.common.TokenHasher;
import com.hideout.config.AppProperties;
import com.hideout.couple.Couple;
import com.hideout.couple.CoupleDtos.CoupleSpaceResponse;
import com.hideout.couple.CoupleMember;
import com.hideout.couple.CoupleMemberRepository;
import com.hideout.couple.CoupleMemberRole;
import com.hideout.couple.CoupleMemberStatus;
import com.hideout.couple.CoupleRepository;
import com.hideout.couple.CoupleService;
import com.hideout.couple.CoupleStatus;
import com.hideout.invitation.InvitationDtos.CreateInvitationRequest;
import com.hideout.invitation.InvitationDtos.CreatedInvitationResponse;
import com.hideout.invitation.InvitationDtos.InvitationResponse;
import com.hideout.invitation.InvitationDtos.InvitationValidationResponse;
import com.hideout.security.CoupleAuthorizationService;
import com.hideout.user.User;
import com.hideout.user.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InvitationService {

    private final InvitationRepository invitationRepository;
    private final CoupleRepository coupleRepository;
    private final CoupleMemberRepository coupleMemberRepository;
    private final UserRepository userRepository;
    private final CoupleService coupleService;
    private final CoupleAuthorizationService authService;
    private final AuditService auditService;
    private final AppProperties appProperties;

    public InvitationService(
            InvitationRepository invitationRepository,
            CoupleRepository coupleRepository,
            CoupleMemberRepository coupleMemberRepository,
            UserRepository userRepository,
            CoupleService coupleService,
            CoupleAuthorizationService authService,
            AuditService auditService,
            AppProperties appProperties
    ) {
        this.invitationRepository = invitationRepository;
        this.coupleRepository = coupleRepository;
        this.coupleMemberRepository = coupleMemberRepository;
        this.userRepository = userRepository;
        this.coupleService = coupleService;
        this.authService = authService;
        this.auditService = auditService;
        this.appProperties = appProperties;
    }

    @Transactional
    public CreatedInvitationResponse createInvitation(UUID userId, CreateInvitationRequest request, HttpServletRequest httpRequest) {
        CoupleMember membership = authService.requireActiveMembership(userId);
        Couple couple = coupleRepository.findByIdForUpdate(membership.getCouple().getId())
                .orElseThrow(() -> ApiException.notFound("COUPLE_NOT_FOUND", "Couple space not found."));

        long activeCount = coupleMemberRepository.countByCoupleIdAndStatus(couple.getId(), CoupleMemberStatus.ACTIVE);
        if (activeCount >= CoupleService.MAX_MEMBERS) {
            throw ApiException.conflict("COUPLE_FULL", "This private HideOUT already has two connected members.");
        }

        // Revoke previous pending invitations so only one active link exists at a time
        Instant now = Instant.now();
        List<Invitation> existingPending = invitationRepository.findAllByCoupleIdAndStatus(couple.getId(), InvitationStatus.PENDING);
        for (Invitation old : existingPending) {
            old.setStatus(InvitationStatus.REVOKED);
            old.setRevokedAt(now);
            invitationRepository.save(old);
        }

        String rawToken = TokenHasher.generateOpaqueToken(32);
        String tokenHash = TokenHasher.sha256Hex(rawToken);
        String tokenHint = rawToken.substring(Math.max(0, rawToken.length() - 6));

        long ttlHours = (request != null && request.expiresInHours() != null)
                ? request.expiresInHours()
                : appProperties.getInvitation().getTtlHours();

        User creator = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User not found."));

        Invitation invitation = new Invitation();
        invitation.setCouple(couple);
        invitation.setCreatedByUser(creator);
        if (request != null && request.inviteeEmail() != null && !request.inviteeEmail().isBlank()) {
            invitation.setInviteeEmail(request.inviteeEmail().trim().toLowerCase());
        }
        invitation.setTokenHash(tokenHash);
        invitation.setTokenHint(tokenHint);
        invitation.setStatus(InvitationStatus.PENDING);
        invitation.setExpiresAt(now.plus(Duration.ofHours(ttlHours)));

        invitation = invitationRepository.save(invitation);

        auditService.record(userId, couple.getId(), "INVITATION_CREATED", httpRequest,
                Map.of("invitationId", invitation.getId().toString(), "expiresAt", invitation.getExpiresAt().toString()));

        String baseUrl = appProperties.getFrontendUrl().replaceAll("/+$", "");
        String inviteUrl = baseUrl + "/invite/" + rawToken;

        return new CreatedInvitationResponse(toResponse(invitation, now), rawToken, inviteUrl);
    }

    @Transactional(readOnly = true)
    public List<InvitationResponse> listInvitations(UUID userId) {
        CoupleMember membership = authService.requireActiveMembership(userId);
        Instant now = Instant.now();
        return invitationRepository.findAllByCoupleIdOrderByCreatedAtDesc(membership.getCouple().getId())
                .stream()
                .map(inv -> toResponse(inv, now))
                .toList();
    }

    @Transactional
    public void revokeInvitation(UUID userId, UUID invitationId, HttpServletRequest httpRequest) {
        CoupleMember membership = authService.requireActiveMembership(userId);
        Invitation invitation = invitationRepository.findByIdAndCoupleId(invitationId, membership.getCouple().getId())
                .orElseThrow(() -> ApiException.notFound("INVITATION_NOT_FOUND", "Invitation not found."));

        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw ApiException.conflict("INVITATION_NOT_PENDING", "Only pending invitations can be revoked.");
        }

        invitation.setStatus(InvitationStatus.REVOKED);
        invitation.setRevokedAt(Instant.now());
        invitationRepository.save(invitation);

        auditService.record(userId, membership.getCouple().getId(), "INVITATION_REVOKED", httpRequest,
                Map.of("invitationId", invitation.getId().toString()));
    }

    @Transactional(readOnly = true)
    public InvitationValidationResponse validateToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return invalid("INVALID", "This invitation link is invalid.");
        }

        String hash = TokenHasher.sha256Hex(rawToken.trim());
        Invitation invitation = invitationRepository.findByTokenHashWithDetails(hash).orElse(null);
        if (invitation == null) {
            return invalid("INVALID", "This invitation link could not be found.");
        }

        Instant now = Instant.now();
        if (invitation.getStatus() == InvitationStatus.ACCEPTED) {
            return invalid("ACCEPTED", "This invitation has already been used.");
        }
        if (invitation.getStatus() == InvitationStatus.REVOKED) {
            return invalid("REVOKED", "This invitation has been revoked.");
        }
        if (invitation.getExpiresAt().isBefore(now)) {
            return invalid("EXPIRED", "This invitation has expired. Ask your partner for a new link.");
        }

        long activeCount = coupleMemberRepository.countByCoupleIdAndStatus(invitation.getCouple().getId(), CoupleMemberStatus.ACTIVE);
        if (activeCount >= CoupleService.MAX_MEMBERS) {
            return invalid("COUPLE_FULL", "This HideOUT space is already full.");
        }

        return new InvitationValidationResponse(
                true,
                "PENDING",
                invitation.getCouple().getSpaceName(),
                invitation.getCreatedByUser().getDisplayName(),
                invitation.getInviteeEmail() != null && !invitation.getInviteeEmail().isBlank(),
                invitation.getExpiresAt(),
                "You are invited to join a private HideOUT space."
        );
    }

    @Transactional(noRollbackFor = ApiException.class)
    public Couple acceptInvitationForUser(User acceptingUser, String rawToken, HttpServletRequest httpRequest) {
        if (rawToken == null || rawToken.isBlank()) {
            throw ApiException.badRequest("INVITATION_TOKEN_REQUIRED", "Invitation token is required.");
        }

        if (coupleMemberRepository.findFirstByUserIdAndStatus(acceptingUser.getId(), CoupleMemberStatus.ACTIVE).isPresent()) {
            throw ApiException.conflict("ALREADY_IN_COUPLE", "You are already connected to a private HideOUT space.");
        }

        String hash = TokenHasher.sha256Hex(rawToken.trim());
        Invitation invitation = invitationRepository.findByTokenHashWithDetails(hash)
                .orElseThrow(() -> ApiException.notFound("INVITATION_INVALID", "This invitation link is invalid."));

        // Lock couple row so two concurrent accept attempts cannot create a 3rd member
        Couple couple = coupleRepository.findByIdForUpdate(invitation.getCouple().getId())
                .orElseThrow(() -> ApiException.notFound("COUPLE_NOT_FOUND", "Private space not found."));

        Instant now = Instant.now();
        if (invitation.getStatus() == InvitationStatus.ACCEPTED) {
            throw ApiException.conflict("INVITATION_ALREADY_USED", "This invitation link has already been used.");
        }
        if (invitation.getStatus() == InvitationStatus.REVOKED) {
            throw ApiException.conflict("INVITATION_REVOKED", "This invitation link has been revoked.");
        }
        if (invitation.getExpiresAt().isBefore(now)) {
            invitation.setStatus(InvitationStatus.EXPIRED);
            invitationRepository.save(invitation);
            throw ApiException.conflict("INVITATION_EXPIRED", "This invitation link has expired.");
        }

        if (invitation.getInviteeEmail() != null && !invitation.getInviteeEmail().isBlank()
                && !invitation.getInviteeEmail().equalsIgnoreCase(acceptingUser.getEmail())) {
            throw ApiException.forbidden("INVITATION_EMAIL_MISMATCH", "This invitation was created for a different email address.");
        }

        long activeMembers = coupleMemberRepository.countByCoupleIdAndStatus(couple.getId(), CoupleMemberStatus.ACTIVE);
        if (activeMembers >= CoupleService.MAX_MEMBERS) {
            throw ApiException.conflict("COUPLE_FULL", "This HideOUT space already has two active members.");
        }

        // Prevent a third user or duplicate self-accept
        if (coupleMemberRepository.findByCoupleIdAndUserIdAndStatus(couple.getId(), acceptingUser.getId(), CoupleMemberStatus.ACTIVE).isPresent()) {
            throw ApiException.conflict("ALREADY_MEMBER", "You are already a member of this space.");
        }

        CoupleMember partnerMember = new CoupleMember();
        partnerMember.setCouple(couple);
        partnerMember.setUser(acceptingUser);
        partnerMember.setMemberRole(CoupleMemberRole.PARTNER);
        partnerMember.setStatus(CoupleMemberStatus.ACTIVE);
        partnerMember.setJoinedAt(now);
        coupleMemberRepository.save(partnerMember);

        invitation.setStatus(InvitationStatus.ACCEPTED);
        invitation.setAcceptedByUser(acceptingUser);
        invitation.setAcceptedAt(now);
        invitationRepository.save(invitation);

        // Revoke any other pending invitations for this couple
        List<Invitation> others = invitationRepository.findAllByCoupleIdAndStatus(couple.getId(), InvitationStatus.PENDING);
        for (Invitation other : others) {
            if (!other.getId().equals(invitation.getId())) {
                other.setStatus(InvitationStatus.REVOKED);
                other.setRevokedAt(now);
                invitationRepository.save(other);
            }
        }

        couple.setStatus(CoupleStatus.ACTIVE);
        couple = coupleRepository.save(couple);

        auditService.record(acceptingUser.getId(), couple.getId(), "INVITATION_ACCEPTED", httpRequest,
                Map.of("invitationId", invitation.getId().toString()));
        return couple;
    }

    @Transactional
    public CoupleSpaceResponse acceptInvitation(UUID userId, String rawToken, HttpServletRequest httpRequest) {
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User not found."));
        Couple couple = acceptInvitationForUser(user, rawToken, httpRequest);
        return coupleService.buildCoupleResponse(couple, userId);
    }

    private InvitationValidationResponse invalid(String status, String message) {
        return new InvitationValidationResponse(false, status, null, null, false, null, message);
    }

    private InvitationResponse toResponse(Invitation invitation, Instant now) {
        InvitationStatus effectiveStatus = invitation.getStatus();
        if (effectiveStatus == InvitationStatus.PENDING && invitation.getExpiresAt().isBefore(now)) {
            effectiveStatus = InvitationStatus.EXPIRED;
        }
        return new InvitationResponse(
                invitation.getId(),
                invitation.getInviteeEmail(),
                invitation.getTokenHint(),
                effectiveStatus,
                invitation.getExpiresAt(),
                invitation.getAcceptedAt(),
                invitation.getRevokedAt(),
                invitation.getCreatedAt()
        );
    }
}
