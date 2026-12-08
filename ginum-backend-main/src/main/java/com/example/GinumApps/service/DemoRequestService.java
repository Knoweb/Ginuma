package com.example.GinumApps.service;

import com.example.GinumApps.dto.DemoRequestDtos.CreateRequest;
import com.example.GinumApps.dto.DemoRequestDtos.ReviewRequest;
import com.example.GinumApps.dto.DemoRequestDtos.Response;
import com.example.GinumApps.dto.DemoRequestDtos.ListResponse;
import com.example.GinumApps.enums.DemoRequestStatus;
import com.example.GinumApps.model.DemoRequest;
import com.example.GinumApps.repository.DemoRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class DemoRequestService {
    private final DemoRequestRepository repository;

    @Transactional(readOnly = true)
    public ListResponse list(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Page must be non-negative and size must be between 1 and 100.");
        }
        var results = repository.findAll(PageRequest.of(page, size,
                Sort.by(Sort.Direction.DESC, "id")));
        return new ListResponse(results.getContent().stream().map(this::toResponse).toList(),
                results.getNumber(), results.getSize(), results.getTotalElements(), results.getTotalPages());
    }

    @Transactional
    public Response create(CreateRequest input) {
        DemoRequest request = new DemoRequest();
        request.setCompanyName(input.companyName().trim());
        request.setContactName(input.contactName().trim());
        request.setEmail(input.email().trim());
        request.setRequestedDate(LocalDate.now(ZoneId.of("Asia/Colombo")));
        request.setStatus(DemoRequestStatus.PENDING);
        return toResponse(repository.saveAndFlush(request));
    }

    @Transactional
    public Response review(Long id, ReviewRequest input, String administrator) {
        DemoRequest request = repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Demo request not found."));
        if (!Objects.equals(request.getVersion(), input.version())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This request has changed. Refresh it and try again.");
        }

        DemoRequestStatus current = request.getStatus();
        DemoRequestStatus next = input.status();
        boolean allowed = (current == DemoRequestStatus.PENDING &&
                (next == DemoRequestStatus.APPROVED || next == DemoRequestStatus.REJECTED)) ||
                ((current == DemoRequestStatus.APPROVED || current == DemoRequestStatus.REJECTED)
                        && next == DemoRequestStatus.PENDING);
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Invalid request status transition.");
        }
        if (next == DemoRequestStatus.REJECTED) {
            if (input.rejectionReason() == null || input.rejectionReason().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter a reason for rejection.");
            }
            request.setRejectionReason(input.rejectionReason().trim());
        } else {
            request.setRejectionReason(null);
        }
        request.setStatus(next);
        request.setReviewedBy(administrator);
        request.setReviewedAt(Instant.now());
        return toResponse(repository.saveAndFlush(request));
    }

    private Response toResponse(DemoRequest request) {
        return new Response(request.getId(), request.getVersion(), request.getCompanyName(),
                request.getContactName(), request.getEmail(), request.getRequestedDate(),
                request.getStatus(), request.getRejectionReason(), request.getReviewedBy(), request.getReviewedAt());
    }
}
