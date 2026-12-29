package com.hideout.couple;

import com.hideout.common.ApiException;
import com.hideout.common.AuditService;
import com.hideout.couple.CoupleDtos.CoupleMemberResponse;
import com.hideout.couple.CoupleDtos.CoupleSpaceResponse;
import com.hideout.couple.CoupleDtos.CreateCoupleRequest;
import com.hideout.couple.CoupleDtos.UpdateCoupleRequest;
import com.hideout.security.CoupleAuthorizationService;
import com.hideout.user.PrivacySettings;
import com.hideout.user.PrivacySettingsRepository;
import com.hideout.user.User;
import com.hideout.user.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CoupleService {

    public static final int MAX_MEMBERS = 2;

    private final CoupleRepository coupleRepository;
    private final CoupleMemberRepository coupleMemberRepository;
    private final UserRepository userRepository;
    private final PrivacySettingsRepository privacySettingsRepository;
    private final CoupleAuthorizationService authService;
    private final AuditService auditService;

    public CoupleService(
            CoupleRepository coupleRepository,
            CoupleMemberRepository coupleMemberRepository,
            UserRepository userRepository,
            PrivacySettingsRepository privacySettingsRepository,
            CoupleAuthorizationService authService,
            AuditService auditService
    ) {
        this.coupleRepository = coupleRepository;
        this.coupleMemberRepository = coupleMemberRepository;
        this.userRepository = userRepository;
        this.privacySettingsRepository = privacySettingsRepository;
        this.authService = authService;
        this.auditService = auditService;
    }

    @Transactional
    public Couple createSpaceForUser(User user, String spaceName, LocalDate startDate, LocalDate anniversaryDate, String timezone, HttpServletRequest request) {
        if (coupleMemberRepository.findFirstByUserIdAndStatus(user.getId(), CoupleMemberStatus.ACTIVE).isPresent()) {
            throw ApiException.conflict("ALREADY_IN_COUPLE", "You are already part of a private HideOUT space.");
        }

        Couple couple = new Couple();
        couple.setSpaceName(spaceName != null && !spaceName.isBlank() ? spaceName.trim() : "Our HideOUT");
        couple.setRelationshipStartDate(startDate);
        couple.setAnniversaryDate(anniversaryDate != null ? anniversaryDate : startDate);
        couple.setTimezone(resolveTimezone(timezone, user.getTimezone()));
        couple.setStatus(CoupleStatus.PENDING_PARTNER);
        couple.setCreatedByUserId(user.getId());
        couple = coupleRepository.save(couple);

        CoupleMember member = new CoupleMember();
        member.setCouple(couple);
        member.setUser(user);
        member.setMemberRole(CoupleMemberRole.OWNER);
        member.setStatus(CoupleMemberStatus.ACTIVE);
        member.setJoinedAt(Instant.now());
        coupleMemberRepository.save(member);

        auditService.record(user.getId(), couple.getId(), "COUPLE_SPACE_CREATED", request, Map.of("spaceName", couple.getSpaceName()));
        return couple;
    }

    @Transactional
    public CoupleSpaceResponse createSpace(UUID userId, CreateCoupleRequest request, HttpServletRequest httpRequest) {
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User not found."));
        Couple couple = createSpaceForUser(
                user,
                request.spaceName(),
                request.relationshipStartDate(),
                request.anniversaryDate(),
                request.timezone(),
                httpRequest
        );
        return buildCoupleResponse(couple, userId);
    }

    @Transactional(readOnly = true)
    public Optional<CoupleSpaceResponse> getMyCouple(UUID userId) {
        return authService.findActiveMembership(userId)
                .map(member -> buildCoupleResponse(member.getCouple(), userId));
    }

    @Transactional
    public CoupleSpaceResponse updateMyCouple(UUID userId, UpdateCoupleRequest request, HttpServletRequest httpRequest) {
        CoupleMember membership = authService.requireActiveMembership(userId);
        Couple couple = membership.getCouple();

        couple.setSpaceName(request.spaceName().trim());
        couple.setRelationshipStartDate(request.relationshipStartDate());
        couple.setAnniversaryDate(request.anniversaryDate() != null ? request.anniversaryDate() : request.relationshipStartDate());
        if (request.timezone() != null && !request.timezone().isBlank()) {
            couple.setTimezone(resolveTimezone(request.timezone(), couple.getTimezone()));
        }
        couple = coupleRepository.save(couple);

        auditService.record(userId, couple.getId(), "COUPLE_SPACE_UPDATED", httpRequest, Map.of());
        return buildCoupleResponse(couple, userId);
    }

    @Transactional(readOnly = true)
    public CoupleSpaceResponse buildCoupleResponse(Couple couple, UUID requesterId) {
        List<CoupleMember> members = coupleMemberRepository.findAllByCoupleIdAndStatus(couple.getId(), CoupleMemberStatus.ACTIVE);
        Instant now = Instant.now();

        List<CoupleMemberResponse> memberResponses = members.stream().map(cm -> {
            User memberUser = cm.getUser();
            boolean isSelf = memberUser.getId().equals(requesterId);
            PrivacySettings privacy = privacySettingsRepository.findByUserId(memberUser.getId()).orElse(null);

            boolean allowOnline = isSelf || privacy == null || privacy.isShowOnlineStatus();
            boolean allowLastActive = isSelf || privacy == null || privacy.isShowLastActive();
            boolean online = allowOnline
                    && memberUser.getLastActiveAt() != null
                    && Duration.between(memberUser.getLastActiveAt(), now).toMinutes() < 5;

            return new CoupleMemberResponse(
                    memberUser.getId(),
                    memberUser.getDisplayName(),
                    memberUser.getBio(),
                    memberUser.getAvatarUrl(),
                    memberUser.getTimezone(),
                    cm.getMemberRole(),
                    isSelf,
                    online,
                    allowLastActive,
                    allowLastActive ? memberUser.getLastActiveAt() : null,
                    cm.getJoinedAt()
            );
        }).toList();

        ZoneId zone = safeZone(couple.getTimezone());
        LocalDate today = LocalDate.now(zone);

        Long daysTogether = null;
        if (couple.getRelationshipStartDate() != null && !couple.getRelationshipStartDate().isAfter(today)) {
            daysTogether = ChronoUnit.DAYS.between(couple.getRelationshipStartDate(), today) + 1;
        }

        LocalDate baseAnniversary = couple.getAnniversaryDate() != null
                ? couple.getAnniversaryDate()
                : couple.getRelationshipStartDate();
        LocalDate nextAnniversary = null;
        Long daysUntilAnniversary = null;
        if (baseAnniversary != null) {
            nextAnniversary = computeNextAnniversary(baseAnniversary, today);
            daysUntilAnniversary = ChronoUnit.DAYS.between(today, nextAnniversary);
        }

        return new CoupleSpaceResponse(
                couple.getId(),
                couple.getSpaceName(),
                couple.getStatus(),
                couple.getRelationshipStartDate(),
                couple.getAnniversaryDate(),
                couple.getTimezone(),
                members.size(),
                MAX_MEMBERS,
                daysTogether,
                daysUntilAnniversary,
                nextAnniversary,
                memberResponses,
                couple.getCreatedAt()
        );
    }

    private LocalDate computeNextAnniversary(LocalDate originalDate, LocalDate today) {
        LocalDate candidate = safeMonthDay(today.getYear(), originalDate.getMonthValue(), originalDate.getDayOfMonth());
        if (candidate.isBefore(today)) {
            candidate = safeMonthDay(today.getYear() + 1, originalDate.getMonthValue(), originalDate.getDayOfMonth());
        }
        return candidate;
    }

    private LocalDate safeMonthDay(int year, int month, int day) {
        LocalDate first = LocalDate.of(year, month, 1);
        int clampedDay = Math.min(day, first.lengthOfMonth());
        return LocalDate.of(year, month, clampedDay);
    }

    private String resolveTimezone(String candidate, String fallback) {
        String tz = (candidate != null && !candidate.isBlank()) ? candidate.trim() : fallback;
        try {
            return ZoneId.of(tz).getId();
        } catch (Exception ex) {
            return "UTC";
        }
    }

    private ZoneId safeZone(String timezone) {
        try {
            return ZoneId.of(timezone != null ? timezone : "UTC");
        } catch (Exception ex) {
            return ZoneId.of("UTC");
        }
    }
}
