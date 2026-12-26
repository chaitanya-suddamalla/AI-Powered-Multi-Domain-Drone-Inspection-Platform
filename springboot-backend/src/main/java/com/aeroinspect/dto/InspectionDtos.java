package com.aeroinspect.dto;
import com.aeroinspect.enums.Priority;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
public class InspectionDtos {
  public record CreateRequest(@NotBlank @Size(max=150) String title,@NotBlank String domain,@Size(max=255) String location,@Size(max=2000) String description,Priority priority,LocalDate inspectionDate){}
  public record UpdateRequest(@Size(max=150) String title,@Size(max=255) String location,@Size(max=2000) String description,Priority priority,String status,LocalDate inspectionDate){}
  public record InspectionResponse(Long id,String title,String domain,String location,String description,String priority,String status,LocalDate inspectionDate,Instant createdAt){}
  public record DashboardResponse(long totalInspections,long completedInspections,long pendingInspections,long inProgressInspections,long totalDetectedDefects,List<InspectionResponse> recentInspections){}
  public record ProfileRequest(@NotBlank @Size(min=2,max=100) String name,@Size(max=30) String phone){}
  public record ProfileResponse(Long id,String name,String email,String phone){}
}
