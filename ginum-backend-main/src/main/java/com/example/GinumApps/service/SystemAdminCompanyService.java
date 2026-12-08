package com.example.GinumApps.service;

import com.example.GinumApps.dto.SystemAdminCompanyDtos.*;
import com.example.GinumApps.enums.CompanyRegistrationReviewStatus;
import com.example.GinumApps.repository.SystemAdminCompanyRepository;
import com.example.GinumApps.repository.SystemAdminCompanyRepository.CompanyRow;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class SystemAdminCompanyService {
    private final SystemAdminCompanyRepository repository;

    @Value("${app.company-management.enabled:false}")
    private boolean managementEnabled;
    @Value("${app.company-approval.enabled:false}")
    private boolean approvalRequired;

    @Transactional(readOnly = true)
    public ListResponse list(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page or size.");
        }
        var results = repository.findSummaries(PageRequest.of(page, size));
        return new ListResponse(results.getContent().stream().map(this::toResponse).toList(),
                results.getNumber(), results.getSize(), results.getTotalElements(), results.getTotalPages(),
                managementEnabled, approvalRequired);
    }

    @Transactional
    public Response changeStatus(Integer id, StatusRequest input) {
        if (!managementEnabled) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Company management is not enabled.");
        }
        if (input.expectedActive().equals(input.active())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a different status.");
        }
        // Compare-and-set only the existing company status field; no entity overwrite.
        if (repository.changeStatus(id, input.expectedActive(), input.active()) != 1) {
            if (repository.findSummary(id).isEmpty()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Company not found.");
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Company status has changed. Refresh and try again.");
        }
        return toResponse(repository.findSummary(id).orElseThrow());
    }

    private Response toResponse(CompanyRow row) {
        var registration = row.getRegistrationStatus();
        boolean active = Boolean.TRUE.equals(row.getActive());
        boolean verified = !Boolean.FALSE.equals(row.getEmailVerified());
        boolean eligible = (!managementEnabled || active) && (!approvalRequired || registration == null
                || registration == CompanyRegistrationReviewStatus.APPROVED) && verified;
        return new Response(row.getCompanyId(), row.getCompanyName(),
                row.getCompanyCategory() == null ? null : row.getCompanyCategory().name(),
                row.getEmail(), row.getDateJoined(), active, verified, row.getPackageName(),
                registration == null ? "LEGACY" : registration.name(), eligible);
    }
}
