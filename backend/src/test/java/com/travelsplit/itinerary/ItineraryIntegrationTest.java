package com.travelsplit.itinerary;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ItineraryIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper objectMapper;

    private MockHttpSession registerAndLogin(String username, String name, String email) throws Exception {
        var result = mvc.perform(post("/api/auth/register")
            .contentType("application/json")
            .content("""
                {"username":"%s","name":"%s","email":"%s","password":"itinerary-password-1"}
                """.formatted(username, name, email)))
            .andExpect(status().isCreated())
            .andReturn();
        MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(session);
        return session;
    }

    private UUID createTrip(MockHttpSession session, String title, String startsOn, String endsOn) throws Exception {
        var result = mvc.perform(post("/api/trips")
            .session(session)
            .contentType("application/json")
            .content("""
                {
                  "title": "%s",
                  "destination": "Алтай, Россия",
                  "startsOn": "%s",
                  "endsOn": "%s"
                }
                """.formatted(title, startsOn, endsOn)))
            .andExpect(status().isCreated())
            .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return UUID.fromString(json.get("id").asText());
    }

    @Test
    void unauthenticatedRequestsAreRejected() throws Exception {
        UUID tripId = UUID.randomUUID();
        UUID itemId = UUID.randomUUID();

        mvc.perform(get("/api/trips/{tripId}/itinerary", tripId)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/trips/{tripId}/itinerary", tripId)
            .contentType("application/json")
            .content("""
                {"date":"2027-06-15","title":"Остановка"}
                """))
            .andExpect(status().isUnauthorized());
        mvc.perform(patch("/api/trips/{tripId}/itinerary/{itemId}", tripId, itemId)
            .contentType("application/json")
            .content("""
                {"title":"Обновлено"}
                """))
            .andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/trips/{tripId}/itinerary/{itemId}", tripId, itemId))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void enforcesTripAccessAndDateRangeAndSupportsFullCrud() throws Exception {
        MockHttpSession alice = registerAndLogin("alice.itin", "Алиса", "alice.itin@example.org");
        MockHttpSession bob = registerAndLogin("bob.itin", "Боб", "bob.itin@example.org");

        UUID tripId = createTrip(alice, "Алтай летом", "2027-06-14", "2027-06-20");

        // Non-member cannot view or modify
        mvc.perform(get("/api/trips/{tripId}/itinerary", tripId).session(bob))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/trips/{tripId}/itinerary", tripId)
            .session(bob)
            .contentType("application/json")
            .content("""
                {"date":"2027-06-15","title":"Чужая остановка"}
                """))
            .andExpect(status().isForbidden());

        // Non-existent trip returns 404
        mvc.perform(get("/api/trips/{tripId}/itinerary", UUID.randomUUID()).session(alice))
            .andExpect(status().isNotFound());

        // Malformed UUID returns 400
        mvc.perform(get("/api/trips/not-a-uuid/itinerary").session(alice))
            .andExpect(status().isBadRequest());

        // Date before trip start -> 400
        mvc.perform(post("/api/trips/{tripId}/itinerary", tripId)
            .session(alice)
            .contentType("application/json")
            .content("""
                {"date":"2027-06-13","title":"Слишком рано"}
                """))
            .andExpect(status().isBadRequest());

        // Date after trip end -> 400
        mvc.perform(post("/api/trips/{tripId}/itinerary", tripId)
            .session(alice)
            .contentType("application/json")
            .content("""
                {"date":"2027-06-21","title":"Слишком поздно"}
                """))
            .andExpect(status().isBadRequest());

        // Create two stops on different days
        var firstResult = mvc.perform(post("/api/trips/{tripId}/itinerary", tripId)
            .session(alice)
            .contentType("application/json")
            .content("""
                {
                  "date": "2027-06-16",
                  "time": "10:30",
                  "title": "Перевал Чике-Таман",
                  "location": "Чуйский тракт",
                  "notes": "Смотровая площадка"
                }
                """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.date").value("2027-06-16"))
            .andExpect(jsonPath("$.time").value("10:30"))
            .andExpect(jsonPath("$.title").value("Перевал Чике-Таман"))
            .andExpect(jsonPath("$.location").value("Чуйский тракт"))
            .andExpect(jsonPath("$.notes").value("Смотровая площадка"))
            .andReturn();

        UUID firstId = UUID.fromString(
            objectMapper.readTree(firstResult.getResponse().getContentAsString()).get("id").asText()
        );

        var secondResult = mvc.perform(post("/api/trips/{tripId}/itinerary", tripId)
            .session(alice)
            .contentType("application/json")
            .content("""
                {
                  "date": "2027-06-14",
                  "time": "09:00",
                  "title": "Прибытие в Горно-Алтайск"
                }
                """))
            .andExpect(status().isCreated())
            .andReturn();

        UUID secondId = UUID.fromString(
            objectMapper.readTree(secondResult.getResponse().getContentAsString()).get("id").asText()
        );

        // List returns items sorted by date ascending
        mvc.perform(get("/api/trips/{tripId}/itinerary", tripId).session(alice))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[0].id").value(secondId.toString()))
            .andExpect(jsonPath("$[1].id").value(firstId.toString()));

        // Update cannot move outside trip dates
        mvc.perform(patch("/api/trips/{tripId}/itinerary/{itemId}", tripId, firstId)
            .session(alice)
            .contentType("application/json")
            .content("""
                {"date":"2027-06-25"}
                """))
            .andExpect(status().isBadRequest());

        // Update title, move date to 2027-06-15, and clear time
        mvc.perform(patch("/api/trips/{tripId}/itinerary/{itemId}", tripId, firstId)
            .session(alice)
            .contentType("application/json")
            .content("""
                {
                  "date": "2027-06-15",
                  "clearTime": true,
                  "title": "Мультинские озёра",
                  "location": "Усть-Коксинский район"
                }
                """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.date").value("2027-06-15"))
            .andExpect(jsonPath("$.time").isEmpty())
            .andExpect(jsonPath("$.title").value("Мультинские озёра"))
            .andExpect(jsonPath("$.location").value("Усть-Коксинский район"));

        // Delete item
        mvc.perform(delete("/api/trips/{tripId}/itinerary/{itemId}", tripId, secondId).session(alice))
            .andExpect(status().isNoContent());

        // Deleting again returns 404
        mvc.perform(delete("/api/trips/{tripId}/itinerary/{itemId}", tripId, secondId).session(alice))
            .andExpect(status().isNotFound());

        // Only firstId remains
        mvc.perform(get("/api/trips/{tripId}/itinerary", tripId).session(alice))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].id").value(firstId.toString()));
    }
}
