package com.aeroinspect.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;
import com.aeroinspect.service.YoloStatusService;

@RestController
public class DomainController {
  private static final List<DomainInfo> DOMAINS = List.of(
      new DomainInfo("building", "Building Inspection", "Cracks, surface damage and structural defects.", false, "UNAVAILABLE"),
      new DomainInfo("dam", "Dam Inspection", "Surface cracks, leakage indicators and concrete damage.", false, "UNAVAILABLE"),
      new DomainInfo("solar", "Solar Panel Inspection", "Panel cracks, surface defects and hotspot indicators.", false, "UNAVAILABLE"),
      new DomainInfo("railway", "Railway Track Inspection", "Track defects, rail damage and surface abnormalities.", false, "UNAVAILABLE"),
      new DomainInfo("wind-turbine", "Wind Turbine Inspection", "Blade damage, erosion and surface abnormalities.", false, "UNAVAILABLE"),
      new DomainInfo("pipeline", "Pipeline Inspection", "Corrosion, leak indicators and exposed damage.", false, "UNAVAILABLE"),
      new DomainInfo("road-bridge", "Road & Bridge Inspection", "Road surface defects, joints and bridge damage.", false, "UNAVAILABLE"),
      new DomainInfo("industrial", "Industrial Infrastructure", "Plant structures and equipment surface defects.", false, "UNAVAILABLE"));

  private final YoloStatusService yolo;

  public DomainController(YoloStatusService yolo) { this.yolo = yolo; }

  @GetMapping("/api/domains")
  public List<DomainInfo> domains() {
    boolean available = yolo.status().modelAvailable();
    return DOMAINS.stream().map(domain -> new DomainInfo(domain.id(), domain.name(), domain.description(),
        available, available ? "READY" : "UNAVAILABLE")).toList();
  }

  public record DomainInfo(String id, String name, String description, boolean modelAvailable, String modelStatus) {}
}
