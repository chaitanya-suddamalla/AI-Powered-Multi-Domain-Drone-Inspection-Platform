package com.aeroinspect.dto;
import jakarta.validation.constraints.*;
public class AuthDtos {
  public record RegisterRequest(@NotBlank @Size(min=2,max=100) String name,
      @NotBlank @Email @Size(max=255) String email, @Size(max=30) String phone,
      @NotBlank @Size(min=8,max=100) @Pattern(regexp="(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,100}")
      String password){}
  public record LoginRequest(@NotBlank @Email String email,@NotBlank String password){}
  public record AuthResponse(String token,String name,String email){}
  public record MessageResponse(String message){}
}
