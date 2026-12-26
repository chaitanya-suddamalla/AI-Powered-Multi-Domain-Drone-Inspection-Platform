package com.aeroinspect.repository;
import com.aeroinspect.entity.Detection;
import com.aeroinspect.entity.InspectionImage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface DetectionRepository extends JpaRepository<Detection,Long>{
  List<Detection> findByImageIn(List<InspectionImage> images);
  long countByImageIn(List<InspectionImage> images);
  void deleteByImage(InspectionImage image);
}
