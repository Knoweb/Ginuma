package com.example.GinumApps.controller;

import com.example.GinumApps.dto.SystemAdminItemDtos.*;
import com.example.GinumApps.service.SystemAdminItemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestController
@RequestMapping("/api/system-admin/items")
@RequiredArgsConstructor
public class SystemAdminItemController {
    private final SystemAdminItemService service;

    @GetMapping
    public ListResponse list(@RequestParam(defaultValue = "0") int page,
                             @RequestParam(defaultValue = "50") int size) {
        return service.list(page, size);
    }

    @PatchMapping("/{id}/status")
    public Response changeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest input) {
        return service.changeStatus(id, input);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleStatus(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("message",
                ex.getReason() == null ? "Request failed." : ex.getReason()));
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class,
                       MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Map<String, String>> handleInvalidRequest() {
        return ResponseEntity.badRequest().body(Map.of("message", "Invalid item status request."));
    }
}
