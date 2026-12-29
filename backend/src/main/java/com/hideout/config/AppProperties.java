package com.hideout.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private String frontendUrl = "http://localhost:5173";
    private String allowedOrigins = "http://localhost:5173";
    private boolean cookieSecure = false;
    private String cookieSameSite = "Lax";
    private Jwt jwt = new Jwt();
    private Invitation invitation = new Invitation();
    private PasswordReset passwordReset = new PasswordReset();
    private RateLimit rateLimit = new RateLimit();
    private Redis redis = new Redis();
    private Call call = new Call();

    public List<String> getAllowedOriginList() {
        return List.of(allowedOrigins.split(",")).stream()
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    public String getFrontendUrl() {
        return frontendUrl;
    }

    public void setFrontendUrl(String frontendUrl) {
        this.frontendUrl = frontendUrl;
    }

    public String getAllowedOrigins() {
        return allowedOrigins;
    }

    public void setAllowedOrigins(String allowedOrigins) {
        this.allowedOrigins = allowedOrigins;
    }

    public boolean isCookieSecure() {
        return cookieSecure;
    }

    public void setCookieSecure(boolean cookieSecure) {
        this.cookieSecure = cookieSecure;
    }

    public String getCookieSameSite() {
        return cookieSameSite;
    }

    public void setCookieSameSite(String cookieSameSite) {
        this.cookieSameSite = cookieSameSite;
    }

    public Jwt getJwt() {
        return jwt;
    }

    public void setJwt(Jwt jwt) {
        this.jwt = jwt;
    }

    public Invitation getInvitation() {
        return invitation;
    }

    public void setInvitation(Invitation invitation) {
        this.invitation = invitation;
    }

    public PasswordReset getPasswordReset() {
        return passwordReset;
    }

    public void setPasswordReset(PasswordReset passwordReset) {
        this.passwordReset = passwordReset;
    }

    public RateLimit getRateLimit() {
        return rateLimit;
    }

    public void setRateLimit(RateLimit rateLimit) {
        this.rateLimit = rateLimit;
    }

    public Redis getRedis() {
        return redis;
    }

    public void setRedis(Redis redis) {
        this.redis = redis;
    }

    public Call getCall() {
        return call;
    }

    public void setCall(Call call) {
        this.call = call;
    }

    public static class Call {
        private String turnUrls = "";
        private String turnSharedSecret = "";

        public String getTurnUrls() {
            return turnUrls;
        }

        public void setTurnUrls(String turnUrls) {
            this.turnUrls = turnUrls;
        }

        public String getTurnSharedSecret() {
            return turnSharedSecret;
        }

        public void setTurnSharedSecret(String turnSharedSecret) {
            this.turnSharedSecret = turnSharedSecret;
        }
    }

    public static class Jwt {
        private String secret;
        private long accessExpirationSeconds = 900;
        private long refreshExpirationSeconds = 2592000;
        private String issuer = "hideout-connect";

        public String getSecret() {
            return secret;
        }

        public void setSecret(String secret) {
            this.secret = secret;
        }

        public long getAccessExpirationSeconds() {
            return accessExpirationSeconds;
        }

        public void setAccessExpirationSeconds(long accessExpirationSeconds) {
            this.accessExpirationSeconds = accessExpirationSeconds;
        }

        public long getRefreshExpirationSeconds() {
            return refreshExpirationSeconds;
        }

        public void setRefreshExpirationSeconds(long refreshExpirationSeconds) {
            this.refreshExpirationSeconds = refreshExpirationSeconds;
        }

        public String getIssuer() {
            return issuer;
        }

        public void setIssuer(String issuer) {
            this.issuer = issuer;
        }
    }

    public static class Invitation {
        private long ttlHours = 72;

        public long getTtlHours() {
            return ttlHours;
        }

        public void setTtlHours(long ttlHours) {
            this.ttlHours = ttlHours;
        }
    }

    public static class PasswordReset {
        private long ttlMinutes = 30;
        private boolean exposeTokenInResponse = false;

        public long getTtlMinutes() {
            return ttlMinutes;
        }

        public void setTtlMinutes(long ttlMinutes) {
            this.ttlMinutes = ttlMinutes;
        }

        public boolean isExposeTokenInResponse() {
            return exposeTokenInResponse;
        }

        public void setExposeTokenInResponse(boolean exposeTokenInResponse) {
            this.exposeTokenInResponse = exposeTokenInResponse;
        }
    }

    public static class RateLimit {
        private int authRequestsPerMinute = 30;
        private int publicRequestsPerMinute = 60;

        public int getAuthRequestsPerMinute() {
            return authRequestsPerMinute;
        }

        public void setAuthRequestsPerMinute(int authRequestsPerMinute) {
            this.authRequestsPerMinute = authRequestsPerMinute;
        }

        public int getPublicRequestsPerMinute() {
            return publicRequestsPerMinute;
        }

        public void setPublicRequestsPerMinute(int publicRequestsPerMinute) {
            this.publicRequestsPerMinute = publicRequestsPerMinute;
        }
    }

    public static class Redis {
        private boolean enabled = false;

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }
    }
}
