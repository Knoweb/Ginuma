package com.example.GinumApps.controller;

import com.example.GinumApps.dto.CompanyRegistrationReviewDtos.ReviewRequest;
import com.example.GinumApps.dto.CompanyRegistrationReviewDtos.Response;
import com.example.GinumApps.dto.CompanyRegistrationReviewDtos.ListResponse;
import com.example.GinumApps.service.CompanyRegistrationReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/system-admin/company-requests")
@RequiredArgsConstructor
public class SystemAdminCompanyRegistrationReviewController {
    private final CompanyRegistrationReviewService service;

    @GetMapping
    public ListResponse list(@RequestParam(defaultValue = "0") int page,
                             @RequestParam(defaultValue = "50") int size) {
        return service.list(page, size);
    }

    @PatchMapping("/{id}/review")
    public Response review(@PathVariable Long id, @Valid @RequestBody ReviewRequest input,
                           Authentication authentication) {
        return service.review(id, input, authentication.getName());
    }

    // Local handlers keep expected API errors separate from existing global handlers.
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleStatus(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode())
                .body(Map.of("message", exception.getReason() == null ? "Request failed." : exception.getReason()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .collect(Collectors.joining("; "));
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Map<String, String>> handleMalformedRequest() {
        return ResponseEntity.badRequest().body(Map.of("message", "Invalid request format."));
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<Map<String, String>> handleConflict() {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", "This request has changed. Refresh it and try again."));
    }
}
