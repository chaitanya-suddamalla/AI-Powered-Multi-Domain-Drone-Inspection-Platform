package com.aeroinspect.controller;
import com.aeroinspect.dto.InspectionDtos.*;
import com.aeroinspect.service.InspectionService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/inspections")
public class InspectionController {
  private final InspectionService inspections;
  public InspectionController(InspectionService inspections){this.inspections=inspections;}

  @PostMapping
  public ResponseEntity<InspectionResponse> create(Authentication auth,@Valid @RequestBody CreateRequest request){
    return ResponseEntity.status(HttpStatus.CREATED).body(inspections.create(auth,request));
  }

  @GetMapping
  public List<InspectionResponse> list(Authentication auth){return inspections.list(auth);}

  @GetMapping("/{id}")
  public InspectionResponse get(Authentication auth,@PathVariable Long id){return inspections.get(auth,id);}

  @PutMapping("/{id}")
  public InspectionResponse update(Authentication auth,@PathVariable Long id,@RequestBody UpdateRequest request){
    return inspections.update(auth,id,request);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<Void> delete(Authentication auth,@PathVariable Long id){
    inspections.delete(auth,id);
    return ResponseEntity.noContent().build();
  }
}
