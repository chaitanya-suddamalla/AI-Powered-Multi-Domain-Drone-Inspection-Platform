package com.aeroinspect.controller;
import com.aeroinspect.service.ReportService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/inspections/{id}")
public class ReportController {
  private final ReportService reports;
  public ReportController(ReportService reports){this.reports=reports;}
  @GetMapping("/report")
  public Map<String,Object> report(Authentication auth,@PathVariable Long id){return reports.report(auth,id);}
}
