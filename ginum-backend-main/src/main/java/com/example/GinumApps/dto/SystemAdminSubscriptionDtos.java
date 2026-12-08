package com.example.GinumApps.dto;

import java.time.Instant;
import java.util.List;

public final class SystemAdminSubscriptionDtos {
    private SystemAdminSubscriptionDtos() {}

    public record Response(Integer companyId, String companyName, String email,
                           Integer packageId, String packageName, Boolean companyActive,
                           Instant expiryDate, String expiryStatus) {}
    public record Counts(long notSet, long expired, long expiringSoon, long current) {}
    public record ListResponse(List<Response> items, int page, int size,
                               long totalElements, int totalPages, Instant asOf,
                               Counts counts, boolean paymentManagementAvailable) {}
}
