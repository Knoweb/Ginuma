package com.example.GinumApps.service;

import com.example.GinumApps.dto.SystemAdminSubscriptionDtos.*;
import com.example.GinumApps.repository.SystemAdminSubscriptionRepository;
import com.example.GinumApps.repository.SystemAdminSubscriptionRepository.SubscriptionRow;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

@Service
@RequiredArgsConstructor
public class SystemAdminSubscriptionService {
    private final SystemAdminSubscriptionRepository repository;

    @Transactional(readOnly = true)
    public ListResponse list(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page must be nonnegative and size must be 1 to 100.");
        }
        Instant now = Instant.now().truncatedTo(ChronoUnit.MILLIS);
        Instant soon = now.plus(7, ChronoUnit.DAYS);
        var result = repository.findSummaries(PageRequest.of(page, size));
        var counts = new Counts(repository.countNotSet(), repository.countExpired(Date.from(now)),
                repository.countExpiringSoon(Date.from(now), Date.from(soon)), repository.countCurrent(Date.from(soon)));
        var items = result.getContent().stream().map(row -> toResponse(row, now, soon)).toList();
        return new ListResponse(items, result.getNumber(), result.getSize(), result.getTotalElements(),
                result.getTotalPages(), now, counts, false);
    }

    private Response toResponse(SubscriptionRow row, Instant now, Instant soon) {
        Instant expiry = row.getExpiryDate() == null ? null : Instant.ofEpochMilli(row.getExpiryDate().getTime());
        String status = expiry == null ? "NOT_SET" : !expiry.isAfter(now) ? "EXPIRED"
                : !expiry.isAfter(soon) ? "EXPIRING_SOON" : "CURRENT";
        return new Response(row.getCompanyId(), row.getCompanyName(), row.getEmail(),
                row.getPackageId(), row.getPackageName(), row.getCompanyActive(), expiry, status);
    }
}
