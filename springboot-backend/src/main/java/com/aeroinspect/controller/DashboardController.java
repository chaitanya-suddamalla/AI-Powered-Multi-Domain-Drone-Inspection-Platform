package com.aeroinspect.controller;
import com.aeroinspect.dto.InspectionDtos.DashboardResponse;
import com.aeroinspect.service.InspectionService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
  private final InspectionService inspections;
  public DashboardController(InspectionService inspections){this.inspections=inspections;}
  @GetMapping
  public DashboardResponse dashboard(Authentication auth){return inspections.dashboard(auth);}
}
