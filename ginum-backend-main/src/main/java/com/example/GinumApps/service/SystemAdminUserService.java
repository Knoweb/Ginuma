package com.example.GinumApps.service;

import com.example.GinumApps.dto.SystemAdminUserDtos.*;
import com.example.GinumApps.enums.CompanyRegistrationReviewStatus;
import com.example.GinumApps.repository.SystemAdminUserRepository;
import com.example.GinumApps.repository.SystemAdminUserRepository.UserRow;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class SystemAdminUserService {
    private final SystemAdminUserRepository repository;

    @Value("${app.user-management.enabled:false}")
    private boolean managementEnabled;
    @Value("${app.company-management.enabled:false}")
    private boolean companyManagementEnabled;
    @Value("${app.company-approval.enabled:false}")
    private boolean approvalRequired;

    @Transactional(readOnly = true)
    public ListResponse list(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page or size.");
        }
        var results = repository.findSummaries(PageRequest.of(page, size));
        return new ListResponse(results.getContent().stream().map(this::toResponse).toList(),
                results.getNumber(), results.getSize(), results.getTotalElements(), results.getTotalPages(), managementEnabled);
    }

    @Transactional
    public Response changeStatus(Integer id, StatusRequest input) {
        if (!managementEnabled) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "User management is not enabled.");
        }
        if (input.expectedActive().equals(input.active())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a different status.");
        }
        if (repository.changeStatus(id, input.expectedActive() ? 0 : 1, input.active() ? 0 : 1) != 1) {
            if (repository.findSummary(id).isEmpty()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found.");
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "User status has changed. Refresh and try again.");
        }
        return toResponse(repository.findSummary(id).orElseThrow());
    }

    private Response toResponse(UserRow row) {
        boolean active = !Boolean.TRUE.equals(row.getSuspended());
        var registration = row.getRegistrationStatus();
        boolean companyAllowed = row.getCompanyId() == null ||
                ((!companyManagementEnabled || Boolean.TRUE.equals(row.getCompanyActive())) &&
                 (!approvalRequired || registration == null || registration == CompanyRegistrationReviewStatus.APPROVED));
        return new Response(row.getUserId(), row.getEmail(), row.getRole(), row.getCompanyId(),
                row.getCompanyName(), active, row.getCompanyActive(),
                row.getCompanyId() == null ? "NO_COMPANY" : registration == null ? "LEGACY" : registration.name(),
                (!managementEnabled || active) && companyAllowed);
    }
}
