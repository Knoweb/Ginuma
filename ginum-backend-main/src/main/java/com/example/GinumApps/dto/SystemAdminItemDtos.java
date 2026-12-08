package com.example.GinumApps.dto;

import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;

public final class SystemAdminItemDtos {
    private SystemAdminItemDtos() {}
    public record StatusRequest(@NotNull Boolean expectedActive, @NotNull Boolean active) {}
    public record Response(Long itemId, String itemCode, String name, String category,
                           String itemType, Integer companyId, String companyName,
                           BigDecimal currentStock, String unit, boolean active) {}
    public record ListResponse(List<Response> items, int page, int size, long totalElements,
                               int totalPages, boolean managementEnabled) {}
}
