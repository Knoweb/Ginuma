package com.example.GinumApps.dto;

import com.example.GinumApps.enums.DemoRequestStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class DemoRequestDtos {
    private DemoRequestDtos() {}

    public record CreateRequest(
            @NotBlank @Size(max = 150) String companyName,
            @NotBlank @Size(max = 150) String contactName,
            @NotBlank @Email @Size(max = 254) String email
    ) {}

    public record ReviewRequest(
            @NotNull DemoRequestStatus status,
            @NotNull @PositiveOrZero Long version,
            @Size(max = 1000) String rejectionReason
    ) {}

    public record Response(
            Long id, Long version, String companyName, String contactName,
            String email, LocalDate requestedDate, DemoRequestStatus status,
            String rejectionReason, String reviewedBy, Instant reviewedAt
    ) {}

    public record ListResponse(
            List<Response> items, int page, int size, long totalElements, int totalPages
    ) {}
}
