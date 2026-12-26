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
public class DetectionService {
  private final UserService users;
  private final InspectionRepository inspections;
  private final InspectionImageRepository images;
  private final DetectionRepository detections;

  public DetectionService(UserService users, InspectionRepository inspections, InspectionImageRepository images,
      DetectionRepository detections) {
    this.users = users;
    this.inspections = inspections;
    this.images = images;
    this.detections = detections;
  }

  public Map<String, Object> detect(Authentication auth, Long id) {
    Inspection inspection = owned(auth, id);
    return Map.of("success", false, "domain", inspection.getDomain(),
        "message", "AI model is not currently available for this domain.");
  }

  public List<Map<String, Object>> list(Authentication auth, Long id) {
    Inspection inspection = owned(auth, id);
    List<InspectionImage> inspectionImages = images.findByInspection(inspection);
    if (inspectionImages.isEmpty()) return List.of();
    return detections.findByImageIn(inspectionImages).stream().map(detection -> {
      Map<String, Object> item = new LinkedHashMap<>();
      item.put("id", detection.getId());
      item.put("defectClass", detection.getDefectClass());
      item.put("confidence", detection.getConfidence());
      item.put("severity", detection.getSeverity());
      item.put("boundingBox", detection.getBoundingBox());
      return item;
    }).toList();
  }

  private Inspection owned(Authentication auth, Long id) {
    return inspections.findByIdAndUser(id, users.currentUser(auth))
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Inspection not found."));
  }
}
