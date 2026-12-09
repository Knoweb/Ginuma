package com.example.GinumApps.controller;

import com.example.GinumApps.dto.SystemAdministratorDtos.Access;
import com.example.GinumApps.dto.SystemAdministratorDtos.Account;
import com.example.GinumApps.dto.SystemAdministratorDtos.CreateRequest;
import com.example.GinumApps.service.SystemAdministratorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/system-admin/administrators")
@RequiredArgsConstructor
public class SystemAdministratorController {
    private final SystemAdministratorService service;

    @GetMapping("/access")
    public ResponseEntity<Access> access(Authentication actor) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Access(service.canManage(actor)));
    }

    @GetMapping
    public ResponseEntity<List<Account>> list(Authentication actor) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.list(actor));
    }

    @PostMapping
    public ResponseEntity<Account> create(Authentication actor, @Valid @RequestBody CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
                .body(service.create(actor, request));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleStatus(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).cacheControl(CacheControl.noStore())
                .body(Map.of("message", ex.getReason() == null ? "Request failed." : ex.getReason()));
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
    public ResponseEntity<Map<String, String>> handleInvalidRequest() {
        return ResponseEntity.badRequest().cacheControl(CacheControl.noStore())
                .body(Map.of("message", "Check the name, email and password requirements."));
    }
}
