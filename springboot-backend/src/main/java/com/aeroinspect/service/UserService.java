package com.aeroinspect.service;

import com.aeroinspect.dto.InspectionDtos.ProfileRequest;
import com.aeroinspect.dto.InspectionDtos.ProfileResponse;
import com.aeroinspect.entity.User;
import com.aeroinspect.exception.ApiException;
import com.aeroinspect.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {
  private final UserRepository users;
  public UserService(UserRepository users) { this.users = users; }

  public User currentUser(Authentication auth) {
    if (auth == null || auth.getName() == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized.");
    return users.findByEmail(auth.getName())
        .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized."));
  }

  @Transactional(readOnly = true)
  public ProfileResponse profile(Authentication auth) { return toProfile(currentUser(auth)); }

  @Transactional
  public ProfileResponse update(Authentication auth, ProfileRequest request) {
    User user = currentUser(auth);
    user.setName(request.name().trim());
    user.setPhone(request.phone());
    return toProfile(users.save(user));
  }

  private ProfileResponse toProfile(User user) {
    return new ProfileResponse(user.getId(), user.getName(), user.getEmail(), user.getPhone());
  }
}
