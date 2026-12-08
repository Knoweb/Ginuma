package com.example.GinumApps.controller;

import com.example.GinumApps.dto.SystemAdminSubscriptionDtos.ListResponse;
import com.example.GinumApps.service.SystemAdminSubscriptionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestController
@RequestMapping("/api/system-admin/subscriptions")
@RequiredArgsConstructor
public class SystemAdminSubscriptionController {
    private final SystemAdminSubscriptionService service;

    @GetMapping
    public ListResponse list(@RequestParam(defaultValue = "0") int page,
                             @RequestParam(defaultValue = "50") int size) {
        return service.list(page, size);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleStatus(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("message",
                ex.getReason() == null ? "Request failed." : ex.getReason()));
    }
}
