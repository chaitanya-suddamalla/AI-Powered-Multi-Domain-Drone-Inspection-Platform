package com.aeroinspect.controller;

import com.aeroinspect.service.ImageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inspections/{id}/images")
public class ImageController {
  private final ImageService images;

  public ImageController(ImageService images) { this.images = images; }

  @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @ResponseStatus(HttpStatus.CREATED)
  public List<Map<String, Object>> upload(Authentication auth, @PathVariable Long id,
      @RequestPart("files") List<MultipartFile> files) {
    return images.upload(auth, id, files);
  }

  @GetMapping
  public List<Map<String, Object>> list(Authentication auth, @PathVariable Long id) {
    return images.list(auth, id);
  }
}
