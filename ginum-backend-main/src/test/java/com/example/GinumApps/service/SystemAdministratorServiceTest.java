package com.example.GinumApps.service;

import com.example.GinumApps.dto.SystemAdministratorDtos.CreateRequest;
import com.example.GinumApps.model.Admin;
import com.example.GinumApps.model.AppUser;
import com.example.GinumApps.model.Company;
import com.example.GinumApps.repository.AdminRepository;
import com.example.GinumApps.repository.AppUserRepository;
import com.example.GinumApps.repository.CompanyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SystemAdministratorServiceTest {
    private final AdminRepository admins = mock(AdminRepository.class);
    private final AppUserRepository users = mock(AppUserRepository.class);
    private final CompanyRepository companies = mock(CompanyRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private SystemAdministratorService service;
    private final Authentication manager = auth("manager@example.invalid", "ROLE_SUPER_ADMIN");
    private final CreateRequest request = new CreateRequest("New Test Admin", "NEW@example.invalid",
            "UnitTestInitialPassword!", "UnitTestCurrentPassword!");

    private static Authentication auth(String name, String role) {
        return new UsernamePasswordAuthenticationToken(name, null, List.of(new SimpleGrantedAuthority(role)));
    }

    @BeforeEach
    void setUp() {
        service = new SystemAdministratorService(admins, users, companies, encoder, "manager@example.invalid");
    }

    private void authorizeManager() {
        Admin admin = new Admin();
        admin.setEmail(manager.getName());
        admin.setPassword("mock-manager-hash");
        when(admins.findByEmail(manager.getName())).thenReturn(Optional.of(admin));
    }

    private void verifiedManager() {
        authorizeManager();
        when(encoder.matches(request.currentPassword(), "mock-manager-hash")).thenReturn(true);
    }

    private void rejected(Authentication actor, HttpStatus status) {
        assertEquals(status, assertThrows(ResponseStatusException.class,
                () -> service.create(actor, request)).getStatusCode());
        verify(admins, never()).saveAndFlush(any(Admin.class));
    }

    @Test void deniesCompany() { rejected(auth(manager.getName(), "ROLE_COMPANY"), HttpStatus.FORBIDDEN); }
    @Test void deniesUnauthenticated() { rejected(null, HttpStatus.FORBIDDEN); }
    @Test void deniesAdminNotOnAllowlist() { rejected(auth("other@example.invalid", "ROLE_SUPER_ADMIN"), HttpStatus.FORBIDDEN); }
    @Test void deniesWhenAllowlistEmpty() {
        service = new SystemAdministratorService(admins, users, companies, encoder, "");
        rejected(manager, HttpStatus.FORBIDDEN);
    }
    @Test void deniesWrongCurrentPassword() { authorizeManager(); rejected(manager, HttpStatus.FORBIDDEN); }
    @Test void deniesDuplicateAdmin() {
        verifiedManager(); when(admins.existsByEmailIgnoreCase("new@example.invalid")).thenReturn(true);
        rejected(manager, HttpStatus.CONFLICT);
    }
    @Test void deniesDuplicateUser() {
        verifiedManager(); when(users.findByEmailIgnoreCase("new@example.invalid")).thenReturn(Optional.of(new AppUser()));
        rejected(manager, HttpStatus.CONFLICT);
    }
    @Test void deniesDuplicateCompany() {
        verifiedManager(); when(companies.findByEmailIgnoreCase("new@example.invalid")).thenReturn(Optional.of(new Company()));
        rejected(manager, HttpStatus.CONFLICT);
    }
    @Test void createsHashedAdmin() {
        verifiedManager();
        when(encoder.encode(request.password())).thenReturn("mock-new-hash");
        when(admins.saveAndFlush(any(Admin.class))).thenAnswer(call -> {
            Admin admin = call.getArgument(0);
            assertEquals("mock-new-hash", admin.getPassword());
            assertEquals("SUPER_ADMIN", admin.getRole());
            admin.setId(123);
            return admin;
        });
        var account = service.create(manager, request);
        assertEquals(123, account.id());
        assertEquals("new@example.invalid", account.email());
        assertEquals("SUPER_ADMIN", account.role());
        assertFalse(account.toString().contains("mock-new-hash"));
    }
}
