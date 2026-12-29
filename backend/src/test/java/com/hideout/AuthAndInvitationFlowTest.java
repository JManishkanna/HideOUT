package com.hideout;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndInvitationFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullCoupleLifecycleEnforcesTwoMembersAndRefreshRotation() throws Exception {
        // 1. Register first user (creates private space)
        MvcResult reg1 = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "Avery",
                                "email", "avery@example.com",
                                "password", "SecurePass123!",
                                "spaceName", "Midnight Cabin"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.couple.spaceName").value("Midnight Cabin"))
                .andExpect(jsonPath("$.couple.status").value("PENDING_PARTNER"))
                .andExpect(jsonPath("$.couple.memberCount").value(1))
                .andReturn();

        JsonNode body1 = objectMapper.readTree(reg1.getResponse().getContentAsString());
        String token1 = body1.get("accessToken").asText();
        Cookie refreshCookie1 = reg1.getResponse().getCookie("hideout_refresh");
        assertThat(refreshCookie1).isNotNull();

        // 2. Refresh-token rotation works & replaying old token triggers reuse revocation
        MvcResult refreshResult = mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(refreshCookie1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();

        Cookie rotatedCookie = refreshResult.getResponse().getCookie("hideout_refresh");
        assertThat(rotatedCookie).isNotNull();
        assertThat(rotatedCookie.getValue()).isNotEqualTo(refreshCookie1.getValue());

        // Replaying old cookie must fail with 401 and invalidate family
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(refreshCookie1))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("SESSION_COMPROMISED"));

        // The rotated token in the same family must now also be revoked
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(rotatedCookie))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("SESSION_COMPROMISED"));

        // 3. Re-login Avery and generate single-use invitation
        MvcResult login1 = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "avery@example.com",
                                "password", "SecurePass123!"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        token1 = objectMapper.readTree(login1.getResponse().getContentAsString()).get("accessToken").asText();

        MvcResult inviteResult = mockMvc.perform(post("/api/v1/invitations")
                        .header("Authorization", "Bearer " + token1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("expiresInHours", 48))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        String inviteToken = objectMapper.readTree(inviteResult.getResponse().getContentAsString()).get("token").asText();

        // 4. Public validate works
        mockMvc.perform(get("/api/v1/invitations/validate/" + inviteToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.spaceName").value("Midnight Cabin"))
                .andExpect(jsonPath("$.inviterName").value("Avery"));

        // 5. Partner registers using invitation token
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "Jordan",
                                "email", "jordan@example.com",
                                "password", "AnotherPass123!",
                                "inviteToken", inviteToken
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.couple.status").value("ACTIVE"))
                .andExpect(jsonPath("$.couple.memberCount").value(2));

        // 6. Third person attempting to reuse invitation is rejected
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "Intruder",
                                "email", "third@example.com",
                                "password", "ThirdPass123!",
                                "inviteToken", inviteToken
                        ))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVITATION_ALREADY_USED"));

        // 7. Full couple cannot generate another invitation
        mockMvc.perform(post("/api/v1/invitations")
                        .header("Authorization", "Bearer " + token1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("COUPLE_FULL"));

        // 8. Update relationship dates and check daysTogether calculation
        mockMvc.perform(patch("/api/v1/couples/me")
                        .header("Authorization", "Bearer " + token1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "spaceName", "Our Sanctuary",
                                "relationshipStartDate", "2024-02-14",
                                "anniversaryDate", "2024-02-14",
                                "timezone", "UTC"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.spaceName").value("Our Sanctuary"))
                .andExpect(jsonPath("$.daysTogether").isNumber())
                .andExpect(jsonPath("$.daysUntilAnniversary").isNumber());

        // 9. Unauthorized access to protected endpoint fails with 401
        mockMvc.perform(get("/api/v1/users/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void forgotAndResetPasswordFlowWorks() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "Sam",
                                "email", "sam@example.com",
                                "password", "OldPassword123!"
                        ))))
                .andExpect(status().isCreated());

        MvcResult forgot = mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "sam@example.com"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.devResetToken").isNotEmpty())
                .andReturn();

        String resetToken = objectMapper.readTree(forgot.getResponse().getContentAsString()).get("devResetToken").asText();

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", resetToken,
                                "newPassword", "NewPassword456!"
                        ))))
                .andExpect(status().isOk());

        // Old password rejected
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "sam@example.com",
                                "password", "OldPassword123!"
                        ))))
                .andExpect(status().isUnauthorized());

        // New password succeeds
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "sam@example.com",
                                "password", "NewPassword456!"
                        ))))
                .andExpect(status().isOk());
    }
}
