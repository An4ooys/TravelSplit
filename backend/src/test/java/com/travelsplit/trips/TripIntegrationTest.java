package com.travelsplit.trips;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelsplit.trips.service.TripAccessService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class TripIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired ObjectMapper objectMapper;
    @Autowired TripAccessService tripAccess;

    private MockHttpSession registerAndLogin(String username, String name, String email) throws Exception {
        var result = mvc.perform(post("/api/auth/register")
            .contentType("application/json")
            .content("""
                {"username":"%s","name":"%s","email":"%s","password":"trip-password-1"}
                """.formatted(username, name, email)))
            .andExpect(status().isCreated())
            .andReturn();
        MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(session);
        return session;
    }

    @Test
    void unauthenticatedRequestsAreRejected() throws Exception {
        mvc.perform(get("/api/me/trips")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/trips")
            .contentType("application/json")
            .content("""
                {"title":"Алтай","destination":"Россия","startsOn":"2027-06-14","endsOn":"2027-06-20"}
                """))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void createTripPersistsTeamAndOrganizerAndIsolatesFromOtherAccounts() throws Exception {
        MockHttpSession aliceSession = registerAndLogin("alice.trip", "Алиса", "alice.trip@example.org");
        MockHttpSession bobSession = registerAndLogin("bob.trip", "Боб", "bob.trip@example.org");

        var createResult = mvc.perform(post("/api/trips")
            .session(aliceSession)
            .contentType("application/json")
            .content("""
                {
                  "title": "Выходные в Карелии",
                  "destination": "Карелия, Россия",
                  "startsOn": "2027-07-01",
                  "endsOn": "2027-07-05",
                  "currency": "rub",
                  "budgetMinor": 4500000,
                  "description": "Поездка к озёрам"
                }
                """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.title").value("Выходные в Карелии"))
            .andExpect(jsonPath("$.destination").value("Карелия, Россия"))
            .andExpect(jsonPath("$.currency").value("RUB"))
            .andExpect(jsonPath("$.budgetMinor").value(4500000))
            .andExpect(jsonPath("$.role").value("ORGANIZER"))
            .andExpect(jsonPath("$.members[0].username").value("alice.trip"))
            .andExpect(jsonPath("$.members[0].role").value("ORGANIZER"))
            .andReturn();

        JsonNode created = objectMapper.readTree(createResult.getResponse().getContentAsString());
        UUID tripId = UUID.fromString(created.get("id").asText());
        UUID teamId = UUID.fromString(created.get("teamId").asText());
        UUID aliceId = UUID.fromString(created.get("members").get(0).get("id").asText());

        // Team and ORGANIZER membership created in DB
        assertEquals(1, jdbc.queryForObject(
            "SELECT COUNT(*) FROM teams WHERE id = ? AND owner_user_id = ?",
            Integer.class, teamId, aliceId
        ));
        assertEquals("ORGANIZER", jdbc.queryForObject(
            "SELECT role FROM team_memberships WHERE team_id = ? AND user_id = ?",
            String.class, teamId, aliceId
        ));

        // Re-login as Alice (simulates new session / restart) -> trip is still visible
        var reloginResult = mvc.perform(post("/api/auth/login")
            .contentType("application/json")
            .content("""
                {"identifier":"alice.trip","password":"trip-password-1"}
                """))
            .andExpect(status().isOk())
            .andReturn();
        MockHttpSession aliceNewSession = (MockHttpSession) reloginResult.getRequest().getSession(false);
        assertNotNull(aliceNewSession);

        mvc.perform(get("/api/me/trips").session(aliceNewSession))
            .andExpect(status().isOk())
            .andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].id").value(tripId.toString()))
            .andExpect(jsonPath("$[0].role").value("ORGANIZER"));

        // Another account does not see Alice's trip
        mvc.perform(get("/api/me/trips").session(bobSession))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(0));

        // Shared TripAccessService checks
        var access = tripAccess.requireMember(tripId, aliceId);
        assertEquals(LocalDate.of(2027, 7, 1), access.startsOn());
        assertEquals(LocalDate.of(2027, 7, 5), access.endsOn());
        assertEquals("ORGANIZER", access.role());

        UUID bobId = jdbc.queryForObject("SELECT id FROM users WHERE username = 'bob.trip'", UUID.class);
        ResponseStatusException forbidden = assertThrows(
            ResponseStatusException.class,
            () -> tripAccess.requireMember(tripId, bobId)
        );
        assertEquals(HttpStatus.FORBIDDEN, forbidden.getStatusCode());
    }

    @Test
    void invalidTripPayloadReturnsBadRequestWithoutPersisting() throws Exception {
        MockHttpSession session = registerAndLogin("charlie.trip", "Чарли", "charlie.trip@example.org");
        int teamsBefore = jdbc.queryForObject("SELECT COUNT(*) FROM teams", Integer.class);
        int tripsBefore = jdbc.queryForObject("SELECT COUNT(*) FROM trips", Integer.class);

        mvc.perform(post("/api/trips")
            .session(session)
            .contentType("application/json")
            .content("""
                {"title":"Алтай","destination":"Россия","startsOn":"2027-06-20","endsOn":"2027-06-14"}
                """))
            .andExpect(status().isBadRequest());

        mvc.perform(post("/api/trips")
            .session(session)
            .contentType("application/json")
            .content("""
                {"title":"","destination":"Россия","startsOn":"2027-06-14","endsOn":"2027-06-20"}
                """))
            .andExpect(status().isBadRequest());

        mvc.perform(post("/api/trips")
            .session(session)
            .contentType("application/json")
            .content("""
                {"title":"Алтай","destination":"Россия","startsOn":"2027-06-14","endsOn":"2027-06-20","budgetMinor":-100}
                """))
            .andExpect(status().isBadRequest());

        assertEquals(teamsBefore, jdbc.queryForObject("SELECT COUNT(*) FROM teams", Integer.class));
        assertEquals(tripsBefore, jdbc.queryForObject("SELECT COUNT(*) FROM trips", Integer.class));
    }
}
