package com.aeroinspect.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.aeroinspect.entity.*;
import com.aeroinspect.enums.InspectionStatus;
import com.aeroinspect.exception.ApiException;
import com.aeroinspect.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class DetectionService {
  private final UserService users;
  private final InspectionRepository inspections;
  private final InspectionImageRepository images;
  private final DetectionRepository detections;
  private final RestClient yoloClient;
  private final Path uploadRoot;
  private final ObjectMapper objectMapper;

  public DetectionService(UserService users, InspectionRepository inspections, InspectionImageRepository images,
      DetectionRepository detections, RestClient.Builder restClientBuilder,
      ObjectMapper objectMapper, @Value("${app.ai-base-url}") String aiBaseUrl,
      @Value("${app.upload-dir}") String uploadDir) {
    this.users = users;
    this.inspections = inspections;
    this.images = images;
    this.detections = detections;
    this.objectMapper = objectMapper;
    this.yoloClient = restClientBuilder.baseUrl(aiBaseUrl).build();
    this.uploadRoot = Path.of(uploadDir).toAbsolutePath().normalize();
  }

  @Transactional
  public Map<String, Object> detect(Authentication auth, Long id) {
    Inspection inspection = owned(auth, id);
    List<InspectionImage> inspectionImages = images.findByInspection(inspection);
    if (inspectionImages.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Upload at least one image before running detection.");
    }

    inspectionImages.forEach(detections::deleteByImage);
    inspection.setStatus(InspectionStatus.IN_PROGRESS);
    try {
      Map<InspectionImage, List<YoloDetection>> analyzed = new LinkedHashMap<>();
      for (InspectionImage image : inspectionImages) {
        Path path = uploadRoot.resolve(image.getImagePath()).normalize();
        if (!path.startsWith(uploadRoot) || !Files.isRegularFile(path)) {
          throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "An uploaded image could not be read.");
        }
        YoloResponse response = yoloClient.post()
            .uri(uriBuilder -> uriBuilder.path("/predict").queryParam("domain", inspection.getDomain()).build())
            .contentType(MediaType.APPLICATION_OCTET_STREAM)
            .body(Files.readAllBytes(path))
            .retrieve()
            .body(YoloResponse.class);
        if (response == null || !response.modelAvailable()) {
          inspection.setStatus(InspectionStatus.FAILED);
          return unavailable(inspection, "YOLO model is not configured. Add trained model weights to the models directory.");
        }
        analyzed.put(image, response.detections() == null ? List.of() : response.detections());
      }
      List<Map<String, Object>> found = new ArrayList<>();
      for (Map.Entry<InspectionImage, List<YoloDetection>> result : analyzed.entrySet()) {
        for (YoloDetection detection : result.getValue()) {
            Detection entity = new Detection();
            entity.setImage(result.getKey());
            entity.setDefectClass(detection.className());
            entity.setConfidence(detection.confidence());
            entity.setSeverity(detection.severity());
            entity.setBoundingBox(detection.boundingBox().toString());
            detections.save(entity);
            found.add(toDetectionMap(entity));
        }
      }
      inspection.setStatus(InspectionStatus.COMPLETED);
      return Map.of("success", true, "modelAvailable", true, "model", "YOLO",
          "domain", inspection.getDomain(), "detectionCount", found.size(),
          "detections", List.copyOf(found), "message", "YOLO image analysis completed.");
    } catch (RestClientResponseException ex) {
      inspection.setStatus(InspectionStatus.FAILED);
      String message = "YOLO inference failed with HTTP " + ex.getStatusCode().value() + ".";
      try {
        JsonNode body = objectMapper.readTree(ex.getResponseBodyAsString());
        if (body.hasNonNull("detail")) message = body.get("detail").asText();
        else if (body.hasNonNull("message")) message = body.get("message").asText();
      } catch (IOException parseError) {
        if (!ex.getStatusText().isBlank()) message = ex.getStatusText();
      }
      return unavailable(inspection, message);
    } catch (ResourceAccessException ex) {
      inspection.setStatus(InspectionStatus.FAILED);
      return unavailable(inspection, "YOLO inference service is unavailable. Start the YOLO service and try again.");
    } catch (IOException ex) {
      inspection.setStatus(InspectionStatus.FAILED);
      throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to read an uploaded image for YOLO inference.");
    }
  }

  public List<Map<String, Object>> list(Authentication auth, Long id) {
    Inspection inspection = owned(auth, id);
    List<InspectionImage> inspectionImages = images.findByInspection(inspection);
    if (inspectionImages.isEmpty()) return List.of();
    return detections.findByImageIn(inspectionImages).stream().map(this::toDetectionMap).toList();
  }

  private Map<String, Object> toDetectionMap(Detection detection) {
    Map<String, Object> item = new LinkedHashMap<>();
    item.put("id", detection.getId());
    item.put("defectClass", detection.getDefectClass());
    item.put("confidence", detection.getConfidence());
    item.put("severity", detection.getSeverity());
    item.put("boundingBox", detection.getBoundingBox());
    return item;
  }

  private Map<String, Object> unavailable(Inspection inspection, String message) {
    return Map.of("success", false, "modelAvailable", false, "model", "YOLO",
        "domain", inspection.getDomain(), "detectionCount", 0, "detections", List.of(),
        "message", message);
  }

  private Inspection owned(Authentication auth, Long id) {
    return inspections.findByIdAndUser(id, users.currentUser(auth))
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Inspection not found."));
  }

  private record YoloResponse(boolean modelAvailable, String model, List<YoloDetection> detections) {}
  private record YoloDetection(String className, Double confidence, String severity, JsonNode boundingBox) {}
}
