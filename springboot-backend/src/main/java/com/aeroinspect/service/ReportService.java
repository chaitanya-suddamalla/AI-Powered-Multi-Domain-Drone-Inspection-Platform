package com.aeroinspect.service;

import com.aeroinspect.entity.*;
import com.aeroinspect.exception.ApiException;
import com.aeroinspect.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class ReportService {
  private final UserService users;
  private final InspectionRepository inspections;
  private final InspectionImageRepository images;
  private final DetectionRepository detections;

  public ReportService(UserService users, InspectionRepository inspections, InspectionImageRepository images,
      DetectionRepository detections) {
    this.users = users;
    this.inspections = inspections;
    this.images = images;
    this.detections = detections;
  }

  public Map<String, Object> report(Authentication auth, Long id) {
    Inspection inspection = inspections.findByIdAndUser(id, users.currentUser(auth))
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Inspection not found."));
    List<InspectionImage> inspectionImages = images.findByInspection(inspection);
    List<Detection> found = inspectionImages.isEmpty() ? List.of() : detections.findByImageIn(inspectionImages);
    List<Map<String, Object>> detectionItems = found.stream().map(detection -> {
      Map<String, Object> item = new LinkedHashMap<>();
      item.put("defectClass", detection.getDefectClass());
      item.put("confidence", detection.getConfidence());
      item.put("severity", detection.getSeverity());
      item.put("boundingBox", detection.getBoundingBox());
      return item;
    }).toList();
    Map<String, Object> report = new LinkedHashMap<>();
    report.put("inspectionId", inspection.getId());
    report.put("title", inspection.getTitle());
    report.put("domain", inspection.getDomain());
    report.put("location", inspection.getLocation());
    report.put("inspectionDate", inspection.getInspectionDate());
    report.put("imageCount", inspectionImages.size());
    report.put("defectCount", found.size());
    report.put("detections", detectionItems);
    report.put("status", inspection.getStatus());
    String aiStatus = switch (inspection.getStatus()) {
      case COMPLETED -> "YOLO inference completed. Detection severity is unassessed and requires expert review.";
      case FAILED -> "YOLO inference failed. Verify that trained model weights are installed and the inference service is running.";
      default -> "YOLO inference has not completed for this inspection.";
    };
    report.put("aiStatus", aiStatus);
    return report;
  }
}
