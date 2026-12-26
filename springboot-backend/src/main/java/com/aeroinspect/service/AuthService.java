package com.aeroinspect.service;

import com.aeroinspect.dto.AuthDtos.AuthResponse;
import com.aeroinspect.dto.AuthDtos.LoginRequest;
import com.aeroinspect.dto.AuthDtos.RegisterRequest;
import com.aeroinspect.entity.User;
import com.aeroinspect.exception.ApiException;
import com.aeroinspect.repository.UserRepository;
import com.aeroinspect.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
  private final UserRepository users;
  private final PasswordEncoder passwords;
  private final JwtService jwt;

  public AuthService(UserRepository users, PasswordEncoder passwords, JwtService jwt) {
    this.users = users;
    this.passwords = passwords;
    this.jwt = jwt;
  }

  @Transactional
  public AuthResponse register(RegisterRequest request) {
    String email = request.email().trim().toLowerCase();
    if (users.existsByEmail(email)) throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
    User user = new User();
    user.setName(request.name().trim());
    user.setEmail(email);
    user.setPhone(request.phone());
    user.setPassword(passwords.encode(request.password()));
    try {
      users.saveAndFlush(user);
    } catch (DataIntegrityViolationException ex) {
      throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
    }
    return new AuthResponse(jwt.issue(user.getEmail()), user.getName(), user.getEmail());
  }

  @Transactional(readOnly = true)
  public AuthResponse login(LoginRequest request) {
    User user = users.findByEmail(request.email().trim().toLowerCase())
        .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));
    if (!passwords.matches(request.password(), user.getPassword())) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
    }
    return new AuthResponse(jwt.issue(user.getEmail()), user.getName(), user.getEmail());
  }
}
