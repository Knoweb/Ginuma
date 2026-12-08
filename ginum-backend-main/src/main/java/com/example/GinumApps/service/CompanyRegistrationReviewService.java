package com.example.GinumApps.service;

import com.example.GinumApps.dto.CompanyRegistrationReviewDtos.*;
import com.example.GinumApps.enums.CompanyRegistrationReviewStatus;
import com.example.GinumApps.model.Company;
import com.example.GinumApps.model.AppUser;
import com.example.GinumApps.model.CompanyRegistrationReview;
import com.example.GinumApps.repository.AdminRepository;
import com.example.GinumApps.repository.AppUserRepository;
import com.example.GinumApps.repository.CompanyRepository;
import com.example.GinumApps.repository.CompanyRegistrationReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class CompanyRegistrationReviewService {
    private final CompanyRegistrationReviewRepository repository;
    private final AdminRepository adminRepository;
    private final AppUserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final com.example.GinumApps.repository.SystemAdminCompanyRepository managementRepository;

    // Rollout switch: local opt-in; do not enable in production without review.
    @Value("${app.company-approval.enabled:false}")
    private boolean approvalRequired;

    @Value("${app.company-management.enabled:false}")
    private boolean managementEnabled;

    @Value("${app.user-management.enabled:false}")
    private boolean userManagementEnabled;

    // Called in the existing registration transaction. No review rows are backfilled.
    @Transactional(propagation = Propagation.MANDATORY)
    public void recordNewRegistration(Company company) {
        CompanyRegistrationReview request = new CompanyRegistrationReview();
        request.setCompany(company);
        request.setRequestedAt(Instant.now());
        request.setStatus(CompanyRegistrationReviewStatus.PENDING);
        repository.saveAndFlush(request);
    }

    @Transactional(readOnly = true)
    public boolean isCompanyApproved(Integer companyId) {
        // Pre-existing companies have no review row and retain existing access rules.
        return !approvalRequired || companyId == null || !repository
                .existsByCompany_CompanyIdAndStatusNot(companyId, CompanyRegistrationReviewStatus.APPROVED);
    }

    // Registration approval and operational suspension are independent controls.
    @Transactional(readOnly = true)
    public boolean allowsCompanyAccess(Integer companyId) {
        return (!managementEnabled || (companyId != null && managementRepository.existsByCompanyIdAndStatusTrue(companyId)))
                && isCompanyApproved(companyId);
    }

    @Transactional(readOnly = true)
    public boolean allowsUserAccess(AppUser user) {
        return (!userManagementEnabled || !Boolean.TRUE.equals(user.getSystemAdminSuspended()))
                && (user.getCompany() == null || allowsCompanyAccess(user.getCompany().getCompanyId()));
    }

    // Enforce company and individual suspension checks for existing JWTs on protected routes.
    // Resolve identity in the same order as CustomUserDetailsService.
    @Transactional(readOnly = true)
    public boolean allowsExistingToken(String username) {
        if (!approvalRequired && !managementEnabled && !userManagementEnabled) return true;
        if (username == null || username.isBlank()) return false;
        if (adminRepository.findByEmail(username).isPresent()) return true;
        var user = userRepository.findByEmailIgnoreCase(username);
        if (user.isPresent()) {
            return allowsUserAccess(user.get());
        }
        var company = companyRepository.findByEmailIgnoreCase(username);
        return company.isPresent() && allowsCompanyAccess(company.get().getCompanyId());
    }

    @Transactional(readOnly = true)
    public ListResponse list(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page or size.");
        }
        var results = repository.findAll(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id")));
        return new ListResponse(results.getContent().stream().map(this::toResponse).toList(),
                results.getNumber(), results.getSize(), results.getTotalElements(), results.getTotalPages(), approvalRequired);
    }

    @Transactional
    public Response review(Long id, ReviewRequest input, String administrator) {
        // Avoid presenting decisions as access controls when the rollout switch is off.
        if (!approvalRequired) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Company approval is not enabled.");
        }
        var request = repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Company registration request not found."));
        if (!Objects.equals(request.getVersion(), input.version())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This request has changed. Refresh and try again.");
        }
        var current = request.getStatus();
        var next = input.status();
        if (!((current == CompanyRegistrationReviewStatus.PENDING &&
                (next == CompanyRegistrationReviewStatus.APPROVED || next == CompanyRegistrationReviewStatus.REJECTED)) ||
                ((current == CompanyRegistrationReviewStatus.APPROVED || current == CompanyRegistrationReviewStatus.REJECTED)
                        && next == CompanyRegistrationReviewStatus.PENDING))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Invalid registration review transition.");
        }
        if (next == CompanyRegistrationReviewStatus.REJECTED) {
            if (input.rejectionReason() == null || input.rejectionReason().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A rejection reason is required.");
            }
            request.setRejectionReason(input.rejectionReason().trim());
        } else {
            request.setRejectionReason(null);
        }
        request.setStatus(next);
        request.setReviewedBy(administrator);
        request.setReviewedAt(Instant.now());
        // Never change company.status, email verification, subscriptions, or accounting data.
        return toResponse(repository.saveAndFlush(request));
    }

    private Response toResponse(CompanyRegistrationReview request) {
        var company = request.getCompany();
        return new Response(request.getId(), request.getVersion(), company.getCompanyId(),
                company.getCompanyName(), company.getCompanyCategory() == null ? null : company.getCompanyCategory().name(),
                company.getEmail(), company.isEmailVerified(), Boolean.TRUE.equals(company.getStatus()),
                request.getRequestedAt(), request.getStatus(), request.getRejectionReason(), request.getReviewedBy(), request.getReviewedAt());
    }
}
