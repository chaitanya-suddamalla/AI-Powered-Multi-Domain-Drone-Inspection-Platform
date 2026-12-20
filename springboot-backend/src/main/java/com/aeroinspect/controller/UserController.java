package com.aeroinspect.controller;
import com.aeroinspect.dto.InspectionDtos.*;
import com.aeroinspect.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {
  private final UserService users;
  public UserController(UserService users){this.users=users;}

  @GetMapping("/profile")
  public ProfileResponse profile(Authentication auth){return users.profile(auth);}

  @PutMapping("/profile")
  public ProfileResponse update(Authentication auth,@Valid @RequestBody ProfileRequest request){
    return users.update(auth,request);
  }
}
