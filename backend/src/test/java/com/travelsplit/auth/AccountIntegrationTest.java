package com.travelsplit.auth;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "travelsplit.test-account.enabled=true",
    "travelsplit.test-account.password=123"
})
@AutoConfigureMockMvc
class AccountIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;

    @Test
    void demoAccountHasItsOwnProfileAndSession() throws Exception {
        var result = mvc.perform(post("/api/auth/login").contentType("application/json").content("""
            {"identifier":"demo","password":"123"}
            """)).andExpect(status().isOk()).andExpect(jsonPath("$.username").value("demo")).andReturn();
        var session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(session);
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk())
            .andExpect(jsonPath("$.username").value("demo"));
        assertEquals(2, jdbc.queryForObject("SELECT COUNT(DISTINCT id) FROM users WHERE username IN ('admin', 'demo')", Integer.class));
        mvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isNoContent());
    }

    @Test
    void demoEntryCreatesASessionWithoutCredentials() throws Exception {
        var result = mvc.perform(post("/api/auth/demo").contentType("application/json").content("{}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.username").value("demo")).andReturn();
        var session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(session);
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk())
            .andExpect(jsonPath("$.username").value("demo"));
        mvc.perform(post("/api/auth/demo").contentType("application/x-www-form-urlencoded").content("name=demo"))
            .andExpect(status().isUnsupportedMediaType());
        mvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isNoContent());
    }

    @Test
    void testAccountUsesTheSamePasswordAndSessionChecks() throws Exception {
        mvc.perform(post("/api/auth/login").contentType("application/json").content("""
            {"identifier":"admin","password":"incorrect"}
            """)).andExpect(status().isUnauthorized());
        var result = mvc.perform(post("/api/auth/login").contentType("application/json").content("""
            {"identifier":"admin","password":"123"}
            """)).andExpect(status().isOk()).andExpect(jsonPath("$.username").value("admin")).andReturn();
        var session = (MockHttpSession) result.getRequest().getSession(false);
        mvc.perform(get("/api/auth/me").session(session))
            .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.username").value("admin"));
        mvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        String hash = jdbc.queryForObject("SELECT password_hash FROM users WHERE username = 'admin'", String.class);
        assertNotNull(hash);
        assertTrue(hash.startsWith("$2"));
    }

    @Test
    void registeredSessionOwnsNotificationIdentityAndCanIssueLinkCode() throws Exception {
        mvc.perform(get("/api/me/notifications").header("X-Demo-User-Id", "anna"))
            .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/register").contentType("application/json").content("""
            {"username":"Test.Traveller","name":"Test Traveller","email":"test@example.org","password":"test-password"}
            """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.username").value("test.traveller"))
            .andExpect(jsonPath("$.password").doesNotExist());
        String hash = jdbc.queryForObject("SELECT password_hash FROM users WHERE username = 'test.traveller'", String.class);
        assertNotNull(hash);
        assertTrue(hash.startsWith("$2"));

        mvc.perform(post("/api/auth/login").contentType("application/json").content("""
            {"identifier":"test.traveller","password":"incorrect"}
            """)).andExpect(status().isUnauthorized());
        var result = mvc.perform(post("/api/auth/login").contentType("application/json").content("""
            {"identifier":"TEST@example.org","password":"test-password"}
            """)).andExpect(status().isOk()).andReturn();
        var session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(session);
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk())
            .andExpect(jsonPath("$.username").value("test.traveller"));
        mvc.perform(post("/api/auth/telegram-link").session(session)).andExpect(status().isOk())
            .andExpect(jsonPath("$.code").isString());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM telegram_link_codes WHERE username = 'test.traveller'", Integer.class));
        mvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }
}
