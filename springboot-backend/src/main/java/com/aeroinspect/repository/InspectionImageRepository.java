package com.aeroinspect.repository;
import com.aeroinspect.entity.InspectionImage;
import com.aeroinspect.entity.Inspection;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface InspectionImageRepository extends JpaRepository<InspectionImage,Long>{ List<InspectionImage> findByInspection(Inspection inspection); }
