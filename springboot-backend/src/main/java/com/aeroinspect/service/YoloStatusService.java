package com.aeroinspect.service;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class YoloStatusService {
  private final RestClient client;

  public YoloStatusService(RestClient.Builder builder, @Value("${app.ai-base-url}") String aiBaseUrl) {
    this.client = builder.baseUrl(aiBaseUrl).build();
  }

  public Status status() {
    try {
      JsonNode response = client.get().uri("/health").retrieve().body(JsonNode.class);
      boolean available = response != null && response.path("modelAvailable").asBoolean(false);
      String message = response == null ? "YOLO service returned an empty status."
          : response.path("message").asText(available ? "YOLO model is ready." : "YOLO weights are not configured.");
      return new Status(available, available ? response.path("model").asText("YOLO") : null, message);
    } catch (RestClientException ex) {
      return new Status(false, null, "YOLO inference service is unavailable.");
    }
  }

  public record Status(boolean modelAvailable, String model, String message) {}
}
