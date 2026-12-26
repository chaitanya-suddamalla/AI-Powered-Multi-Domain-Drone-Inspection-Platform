package com.aeroinspect.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "inspection_images")
public class InspectionImage {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;
  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "inspection_id", nullable = false)
  private Inspection inspection;
  @Column(nullable = false, length = 1000)
  private String imagePath;
  @Column(nullable = false, length = 255)
  private String originalFilename;
  @Column(nullable = false, updatable = false)
  private Instant uploadedAt = Instant.now();

  public Long getId() { return id; }
  public Inspection getInspection() { return inspection; }
  public void setInspection(Inspection inspection) { this.inspection = inspection; }
  public String getImagePath() { return imagePath; }
  public void setImagePath(String imagePath) { this.imagePath = imagePath; }
  public String getOriginalFilename() { return originalFilename; }
  public void setOriginalFilename(String originalFilename) { this.originalFilename = originalFilename; }
  public Instant getUploadedAt() { return uploadedAt; }
}
