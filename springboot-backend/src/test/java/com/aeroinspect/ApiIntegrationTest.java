package com.aeroinspect;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = "app.ai-base-url=http://127.0.0.1:1")
class ApiIntegrationTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper mapper;

  @Test
  void registrationIssuesJwtAndProtectsDashboard() throws Exception {
    mvc.perform(get("/api/ai/status"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.modelAvailable").value(false));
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

  @Test
  void registrationAllowsLoginAndRejectsDuplicateEmail() throws Exception {
    register("login@example.com");

    mvc.perform(post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"LOGIN@example.com","password":"SecurePass1"}
                """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.token").isNotEmpty())
        .andExpect(jsonPath("$.email").value("login@example.com"));

    mvc.perform(post("/api/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"name":"Another User","email":"login@example.com","password":"SecurePass1"}
                """))
        .andExpect(status().isConflict());
  }

  @Test
  void profileCanBeReadAndUpdatedForAuthenticatedUser() throws Exception {
    String token = register("profile@example.com");
    mvc.perform(get("/api/users/profile").header("Authorization", "Bearer " + token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.email").value("profile@example.com"));

    mvc.perform(put("/api/users/profile")
            .header("Authorization", "Bearer " + token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"name":"Updated Inspector","phone":"555-0199"}
                """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("Updated Inspector"))
        .andExpect(jsonPath("$.phone").value("555-0199"));
  }

  @Test
  void imageUploadAndDetectionReportMissingYoloServiceWithoutFakeResults() throws Exception {
    String token = register("image-flow@example.com");
    String inspectionBody = mvc.perform(post("/api/inspections")
            .header("Authorization", "Bearer " + token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"title":"Image flow","domain":"building","location":"North site"}
                """))
        .andExpect(status().isCreated())
        .andReturn().getResponse().getContentAsString();
    long id = mapper.readTree(inspectionBody).get("id").asLong();

    ByteArrayOutputStream png = new ByteArrayOutputStream();
    ImageIO.write(new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB), "png", png);
    MockMultipartFile image = new MockMultipartFile("files", "inspection.png", "image/png", png.toByteArray());
    MockMultipartHttpServletRequestBuilder upload = multipart("/api/inspections/" + id + "/images");
    upload.header("Authorization", "Bearer " + token);
    mvc.perform(upload.file(image))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$[0].originalFilename").value("inspection.png"));

    mvc.perform(post("/api/inspections/" + id + "/detect")
            .header("Authorization", "Bearer " + token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.success").value(false))
        .andExpect(jsonPath("$.model").value("YOLO"))
        .andExpect(jsonPath("$.detections").isEmpty())
        .andExpect(jsonPath("$.message").value("YOLO inference service is unavailable. Start the YOLO service and try again."));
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
