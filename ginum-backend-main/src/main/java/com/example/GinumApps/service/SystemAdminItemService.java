package com.example.GinumApps.service;

import com.example.GinumApps.dto.SystemAdminItemDtos.*;
import com.example.GinumApps.repository.SystemAdminItemRepository;
import com.example.GinumApps.repository.SystemAdminItemRepository.ItemRow;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class SystemAdminItemService {
    private final SystemAdminItemRepository repository;

    @Value("${app.item-management.enabled:false}")
    private boolean managementEnabled;

    @Transactional(readOnly = true)
    public ListResponse list(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page or size.");
        }
        var results = repository.findSummaries(PageRequest.of(page, size));
        return new ListResponse(results.getContent().stream().map(this::toResponse).toList(),
                results.getNumber(), results.getSize(), results.getTotalElements(), results.getTotalPages(),
                managementEnabled);
    }

    @Transactional
    public Response changeStatus(Long id, StatusRequest input) {
        if (!managementEnabled) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Item management is not enabled.");
        }
        if (input.expectedActive().equals(input.active())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a different status.");
        }
        // Update only the active flag, not inventory quantities or financial fields.
        if (repository.changeStatus(id, input.expectedActive(), input.active()) != 1) {
            if (repository.findSummary(id).isEmpty()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found.");
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Item status has changed. Refresh and try again.");
        }
        return toResponse(repository.findSummary(id).orElseThrow());
    }

    private Response toResponse(ItemRow row) {
        return new Response(row.getItemId(), row.getItemCode(), row.getName(), row.getCategory(),
                row.getItemType() == null ? null : row.getItemType().name(), row.getCompanyId(),
                row.getCompanyName(), row.getCurrentStock(), row.getUnit(), Boolean.TRUE.equals(row.getActive()));
    }
}
