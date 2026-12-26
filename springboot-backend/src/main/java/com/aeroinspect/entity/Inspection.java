package com.aeroinspect.entity;

import com.aeroinspect.enums.InspectionStatus;
import com.aeroinspect.enums.Priority;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "inspections", indexes = @Index(name = "idx_inspections_user", columnList = "user_id"))
public class Inspection {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;
  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id", nullable = false)
  private User user;
  @Column(nullable = false, length = 150)
  private String title;
  @Column(nullable = false, length = 100)
  private String domain;
  @Column(length = 255)
  private String location;
  @Column(length = 2000)
  private String description;
  @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
  private Priority priority = Priority.NORMAL;
  private LocalDate inspectionDate;
  @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
  private InspectionStatus status = InspectionStatus.PENDING;
  @Column(nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  public Long getId() { return id; }
  public User getUser() { return user; }
  public void setUser(User user) { this.user = user; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public String getDomain() { return domain; }
  public void setDomain(String domain) { this.domain = domain; }
  public String getLocation() { return location; }
  public void setLocation(String location) { this.location = location; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public Priority getPriority() { return priority; }
  public void setPriority(Priority priority) { this.priority = priority; }
  public LocalDate getInspectionDate() { return inspectionDate; }
  public void setInspectionDate(LocalDate inspectionDate) { this.inspectionDate = inspectionDate; }
  public InspectionStatus getStatus() { return status; }
  public void setStatus(InspectionStatus status) { this.status = status; }
  public Instant getCreatedAt() { return createdAt; }
}
