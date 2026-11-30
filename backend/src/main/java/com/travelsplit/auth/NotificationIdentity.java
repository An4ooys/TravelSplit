package com.travelsplit.auth;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;

@Component
public class NotificationIdentity {
    private final HttpServletRequest request;
    private final boolean demoMode;
    private final String botSecret;

    public NotificationIdentity(HttpServletRequest request, @Value("${travelsplit.demo-mode:false}") boolean demoMode,
                                @Value("${notifications.webhook.secret:}") String botSecret) {
        this.request = request;
        this.demoMode = demoMode;
        this.botSecret = botSecret.trim();
    }

    public String resolve(String claimedUsername) {
        var profile = AccountController.currentProfile(request);
        if (profile != null) return profile.username();
        String username = claimedUsername == null ? "" : claimedUsername.trim().toLowerCase(Locale.ROOT);
        if (username.matches("[a-z0-9._-]{1,64}")) {
            String suppliedSecret = request.getHeader("X-Webhook-Secret");
            if (!botSecret.isEmpty() && suppliedSecret != null && MessageDigest.isEqual(
                    botSecret.getBytes(StandardCharsets.UTF_8), suppliedSecret.getBytes(StandardCharsets.UTF_8))) return username;
            if (demoMode && AccountService.DEMO_NAMES.contains(username)) return username;
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Войдите в аккаунт.");
    }
}
