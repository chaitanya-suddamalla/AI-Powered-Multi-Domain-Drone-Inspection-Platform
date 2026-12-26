package com.aeroinspect.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "detections")
public class Detection {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;
  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "image_id", nullable = false)
  private InspectionImage image;
  @Column(nullable = false, length = 255)
  private String defectClass;
  private Double confidence;
  @Column(length = 30)
  private String severity;
  @Column(length = 1000)
  private String boundingBox;
  @Column(nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  public Long getId() { return id; }
  public InspectionImage getImage() { return image; }
  public String getDefectClass() { return defectClass; }
  public void setDefectClass(String defectClass) { this.defectClass = defectClass; }
  public Double getConfidence() { return confidence; }
  public void setConfidence(Double confidence) { this.confidence = confidence; }
  public String getSeverity() { return severity; }
  public void setSeverity(String severity) { this.severity = severity; }
  public String getBoundingBox() { return boundingBox; }
  public void setBoundingBox(String boundingBox) { this.boundingBox = boundingBox; }
  public void setImage(InspectionImage image) { this.image = image; }
}
