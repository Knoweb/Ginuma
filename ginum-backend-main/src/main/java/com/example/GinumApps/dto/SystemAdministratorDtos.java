package com.example.GinumApps.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class SystemAdministratorDtos {
    private SystemAdministratorDtos() {}

    public record CreateRequest(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 16, max = 72) String password,
            @NotBlank @Size(max = 256) String currentPassword) {
        @Override
        public String toString() { return "CreateRequest[redacted]"; }
    }

    public record Account(Integer id, String name, String email, String role) {}
    public record Access(boolean allowed) {}
}
