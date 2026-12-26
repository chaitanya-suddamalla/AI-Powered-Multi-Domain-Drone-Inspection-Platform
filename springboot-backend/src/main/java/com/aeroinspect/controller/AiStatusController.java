package com.aeroinspect.controller;

import com.aeroinspect.service.YoloStatusService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AiStatusController {
  private final YoloStatusService yolo;

  public AiStatusController(YoloStatusService yolo) { this.yolo = yolo; }

  @GetMapping("/api/ai/status")
  public YoloStatusService.Status status() { return yolo.status(); }
}
