package com.aeroinspect;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiIntegrationTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper mapper;

  @Test
  void registrationIssuesJwtAndProtectsDashboard() throws Exception {
    mvc.perform(get("/api/domains"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].modelAvailable").value(false));
    mvc.perform(get("/api/dashboard"))
        .andExpect(status().isUnauthorized());

    String body = mvc.perform(post("/api/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"name":"Casey Inspector","email":"casey@example.com","phone":"555-0100","password":"SecurePass1"}
                """))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.token").isNotEmpty())
        .andReturn().getResponse().getContentAsString();
    String token = mapper.readTree(body).get("token").asText();

    mvc.perform(get("/api/dashboard").header("Authorization", "Bearer " + token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalInspections").value(0));
  }

  @Test
  void userCannotReadAnotherUsersInspection() throws Exception {
    String token1 = register("first@example.com");
    String token2 = register("second@example.com");

    String inspectionBody = mvc.perform(post("/api/inspections")
            .header("Authorization", "Bearer " + token1)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"title":"Bridge review","domain":"road-bridge","location":"West"}
                """))
        .andExpect(status().isCreated())
        .andReturn().getResponse().getContentAsString();
    JsonNode inspection = mapper.readTree(inspectionBody);
    long id = inspection.get("id").asLong();

    mvc.perform(get("/api/inspections/" + id).header("Authorization", "Bearer " + token2))
        .andExpect(status().isNotFound());
  }

  private String register(String email) throws Exception {
    String body = mvc.perform(post("/api/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content(mapper.writeValueAsString(java.util.Map.of(
                "name", "Test User", "email", email, "password", "SecurePass1"))))
        .andExpect(status().isCreated())
        .andReturn().getResponse().getContentAsString();
    return mapper.readTree(body).get("token").asText();
  }
}
