package com.aeroinspect.service;

import com.aeroinspect.dto.InspectionDtos.*;
import com.aeroinspect.entity.*;
import com.aeroinspect.enums.*;
import com.aeroinspect.exception.ApiException;
import com.aeroinspect.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@Transactional
public class InspectionService {
  private final UserService users;
  private final InspectionRepository inspections;
  private final InspectionImageRepository images;
  private final DetectionRepository detections;

  public InspectionService(UserService users, InspectionRepository inspections,
      InspectionImageRepository images, DetectionRepository detections) {
    this.users = users;
    this.inspections = inspections;
    this.images = images;
    this.detections = detections;
  }

  public InspectionResponse create(Authentication auth, CreateRequest request) {
    Inspection inspection = new Inspection();
    inspection.setUser(users.currentUser(auth));
    inspection.setTitle(request.title().trim());
    inspection.setDomain(request.domain().trim().toLowerCase());
    inspection.setLocation(request.location());
    inspection.setDescription(request.description());
    inspection.setPriority(request.priority() == null ? Priority.NORMAL : request.priority());
    inspection.setInspectionDate(request.inspectionDate());
    inspection.setStatus(InspectionStatus.PENDING);
    return toResponse(inspections.save(inspection));
  }

  @Transactional(readOnly = true)
  public List<InspectionResponse> list(Authentication auth) {
    return inspections.findByUserOrderByCreatedAtDesc(users.currentUser(auth)).stream().map(this::toResponse).toList();
  }

  @Transactional(readOnly = true)
  public InspectionResponse get(Authentication auth, Long id) { return toResponse(owned(auth, id)); }

  public InspectionResponse update(Authentication auth, Long id, UpdateRequest request) {
    Inspection inspection = owned(auth, id);
    if (request.title() != null) inspection.setTitle(request.title().trim());
    if (request.location() != null) inspection.setLocation(request.location());
    if (request.description() != null) inspection.setDescription(request.description());
    if (request.priority() != null) inspection.setPriority(request.priority());
    if (request.inspectionDate() != null) inspection.setInspectionDate(request.inspectionDate());
    if (request.status() != null) {
      try {
        inspection.setStatus(InspectionStatus.valueOf(request.status().trim().toUpperCase().replace(' ', '_')));
      } catch (IllegalArgumentException ex) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid inspection status.");
      }
    }
    return toResponse(inspections.save(inspection));
  }

  public void delete(Authentication auth, Long id) { inspections.delete(owned(auth, id)); }

  private Inspection owned(Authentication auth, Long id) {
    return inspections.findByIdAndUser(id, users.currentUser(auth))
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Inspection not found."));
  }

  private InspectionResponse toResponse(Inspection i) {
    return new InspectionResponse(i.getId(), i.getTitle(), i.getDomain(), i.getLocation(), i.getDescription(),
        i.getPriority().name(), i.getStatus().name(), i.getInspectionDate(), i.getCreatedAt());
  }

  @Transactional(readOnly = true)
  public DashboardResponse dashboard(Authentication auth) {
    List<Inspection> all = inspections.findByUserOrderByCreatedAtDesc(users.currentUser(auth));
    long completed = all.stream().filter(i -> i.getStatus() == InspectionStatus.COMPLETED).count();
    long pending = all.stream().filter(i -> i.getStatus() == InspectionStatus.PENDING).count();
    long inProgress = all.stream().filter(i -> i.getStatus() == InspectionStatus.IN_PROGRESS).count();
    List<InspectionImage> uploadedImages = all.stream().flatMap(i -> images.findByInspection(i).stream()).toList();
    long defectCount = uploadedImages.isEmpty() ? 0 : detections.countByImageIn(uploadedImages);
    List<InspectionResponse> recent = all.stream().limit(5).map(this::toResponse).toList();
    return new DashboardResponse(all.size(), completed, pending, inProgress, defectCount, recent);
  }
}
