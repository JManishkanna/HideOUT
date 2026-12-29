package com.hideout.security;

import com.hideout.common.ApiException;
import com.hideout.couple.CoupleMember;
import com.hideout.couple.CoupleMemberRepository;
import com.hideout.couple.CoupleMemberStatus;
import java.util.Optional;
import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class CoupleAuthorizationService {

    private final CoupleMemberRepository coupleMemberRepository;

    public CoupleAuthorizationService(CoupleMemberRepository coupleMemberRepository) {
        this.coupleMemberRepository = coupleMemberRepository;
    }

    public UserPrincipal currentPrincipal() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            throw ApiException.unauthorized("UNAUTHENTICATED", "Authentication is required.");
        }
        return principal;
    }

    public UUID currentUserId() {
        return currentPrincipal().getId();
    }

    public UUID currentSessionId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getCredentials() instanceof UUID sessionId) {
            return sessionId;
        }
        return null;
    }

    public Optional<CoupleMember> findActiveMembership(UUID userId) {
        return coupleMemberRepository.findFirstByUserIdAndStatus(userId, CoupleMemberStatus.ACTIVE);
    }

    public CoupleMember requireActiveMembership(UUID userId) {
        return findActiveMembership(userId)
                .orElseThrow(() -> ApiException.forbidden(
                        "COUPLE_REQUIRED",
                        "Create or join a private HideOUT space before accessing this resource."
                ));
    }

    public CoupleMember requireCoupleAccess(UUID userId, UUID coupleId) {
        return coupleMemberRepository.findByCoupleIdAndUserIdAndStatus(coupleId, userId, CoupleMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.forbidden(
                        "COUPLE_ACCESS_DENIED",
                        "You do not have access to this private space."
                ));
    }
}
