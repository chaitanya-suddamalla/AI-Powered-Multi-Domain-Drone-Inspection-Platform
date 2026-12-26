package com.aeroinspect.service;

import com.aeroinspect.entity.*;
import com.aeroinspect.exception.ApiException;
import com.aeroinspect.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import javax.imageio.ImageIO;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;

@Service
@Transactional
public class ImageService {
  private static final long MAX_IMAGE_SIZE = 10L * 1024 * 1024;
  private final UserService users;
  private final InspectionRepository inspections;
  private final InspectionImageRepository images;
  private final Path uploadRoot;

  public ImageService(UserService users, InspectionRepository inspections, InspectionImageRepository images,
      @Value("${app.upload-dir}") String uploadDir) {
    this.users = users;
    this.inspections = inspections;
    this.images = images;
    this.uploadRoot = Path.of(uploadDir).toAbsolutePath().normalize();
  }

  public List<Map<String, Object>> upload(Authentication auth, Long inspectionId, List<MultipartFile> files) {
    Inspection inspection = ownedInspection(auth, inspectionId);
    if (files == null || files.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "At least one image is required.");
    List<PreparedImage> prepared = files.stream().map(this::validate).toList();
    List<Map<String, Object>> result = new ArrayList<>();
    for (PreparedImage item : prepared) {
      String relative = inspectionId + "/" + UUID.randomUUID() + item.extension();
      Path target = uploadRoot.resolve(relative).normalize();
      if (!target.startsWith(uploadRoot)) throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid image path.");
      try {
        Files.createDirectories(target.getParent());
        Files.write(target, item.bytes(), StandardOpenOption.CREATE_NEW);
      } catch (IOException ex) {
        throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to store uploaded image.");
      }
      InspectionImage image = new InspectionImage();
      image.setInspection(inspection);
      image.setImagePath(relative);
      image.setOriginalFilename(item.originalFilename());
      images.save(image);
      result.add(Map.of("id", image.getId(), "originalFilename", item.originalFilename()));
    }
    return result;
  }

  @Transactional(readOnly = true)
  public List<Map<String, Object>> list(Authentication auth, Long inspectionId) {
    Inspection inspection = ownedInspection(auth, inspectionId);
    return images.findByInspection(inspection).stream()
        .map(image -> Map.<String, Object>of("id", image.getId(), "originalFilename", image.getOriginalFilename()))
        .toList();
  }

  private Inspection ownedInspection(Authentication auth, Long id) {
    return inspections.findByIdAndUser(id, users.currentUser(auth))
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Inspection not found."));
  }

  private PreparedImage validate(MultipartFile file) {
    String original = file.getOriginalFilename() == null ? "image" : Path.of(file.getOriginalFilename()).getFileName().toString();
    if (file.isEmpty() || file.getSize() > MAX_IMAGE_SIZE) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Images must be non-empty and no larger than 10 MB.");
    }
    String contentType = file.getContentType();
    String extension;
    if ("image/jpeg".equals(contentType)) extension = ".jpg";
    else if ("image/png".equals(contentType)) extension = ".png";
    else throw new ApiException(HttpStatus.BAD_REQUEST, "Only JPG, JPEG and PNG images are supported.");
    try {
      byte[] bytes = file.getBytes();
      if (ImageIO.read(new ByteArrayInputStream(bytes)) == null) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded file is not a valid image.");
      }
      return new PreparedImage(original, extension, bytes);
    } catch (IOException ex) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Unable to read uploaded image.");
    }
  }

  private record PreparedImage(String originalFilename, String extension, byte[] bytes) {}
}
