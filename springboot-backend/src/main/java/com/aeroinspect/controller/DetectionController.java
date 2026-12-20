package com.aeroinspect.controller;
import com.aeroinspect.service.DetectionService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/inspections/{id}")
public class DetectionController {
  private final DetectionService detections;
  public DetectionController(DetectionService detections){this.detections=detections;}
  @PostMapping("/detect")
  public Map<String,Object> detect(Authentication auth,@PathVariable Long id){return detections.detect(auth,id);}
  @GetMapping("/detections")
  public List<Map<String,Object>> list(Authentication auth,@PathVariable Long id){return detections.list(auth,id);}
}
