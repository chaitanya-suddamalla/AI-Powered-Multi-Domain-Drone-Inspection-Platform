package com.aeroinspect.repository;
import com.aeroinspect.entity.Inspection;
import com.aeroinspect.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
public interface InspectionRepository extends JpaRepository<Inspection,Long>{
  List<Inspection> findByUserOrderByCreatedAtDesc(User user);
  Optional<Inspection> findByIdAndUser(Long id,User user);
  @Query("select i.status, count(i) from Inspection i where i.user=:user group by i.status")
  List<Object[]> statusCounts(@Param("user") User user);
}
