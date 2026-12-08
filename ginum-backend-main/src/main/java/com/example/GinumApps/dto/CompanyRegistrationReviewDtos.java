package com.example.GinumApps.dto;

import com.example.GinumApps.enums.CompanyRegistrationReviewStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class CompanyRegistrationReviewDtos {
    private CompanyRegistrationReviewDtos() {}

    public record ReviewRequest(
            @NotNull CompanyRegistrationReviewStatus status,
            @NotNull @PositiveOrZero Long version,
            @Size(max = 1000) String rejectionReason
    ) {}

    public record Response(
            Long id, Long version, Integer companyId, String companyName,
            String companyCategory, String email, boolean emailVerified,
            boolean companyActive, Instant requestedAt, CompanyRegistrationReviewStatus status,
            String rejectionReason, String reviewedBy, Instant reviewedAt
    ) {}

    public record ListResponse(
            List<Response> items, int page, int size, long totalElements, int totalPages,
            boolean approvalRequired
    ) {}
}
