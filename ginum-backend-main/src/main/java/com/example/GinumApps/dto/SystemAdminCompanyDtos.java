package com.example.GinumApps.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.List;

public final class SystemAdminCompanyDtos {
    private SystemAdminCompanyDtos() {}
    public record StatusRequest(@NotNull Boolean expectedActive, @NotNull Boolean active) {}
    public record Response(Integer companyId, String companyName, String companyCategory,
                           String email, LocalDate dateJoined, boolean active, boolean emailVerified,
                           String packageName, String registrationStatus, boolean eligibleByCompanyControls) {}
    public record ListResponse(List<Response> items, int page, int size, long totalElements,
                               int totalPages, boolean managementEnabled, boolean approvalRequired) {}
}
