package com.example.GinumApps.dto;

import jakarta.validation.constraints.NotNull;
import java.util.List;

public final class SystemAdminUserDtos {
    private SystemAdminUserDtos() {}
    public record StatusRequest(@NotNull Boolean expectedActive, @NotNull Boolean active) {}
    public record Response(Integer userId, String email, String role, Integer companyId,
                           String companyName, boolean active, Boolean companyActive,
                           String registrationStatus, boolean eligibleByAdminControls) {}
    public record ListResponse(List<Response> items, int page, int size, long totalElements,
                               int totalPages, boolean managementEnabled) {}
}
