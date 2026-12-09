package com.example.GinumApps.service;

import com.example.GinumApps.dto.AppUserRequestDto;
import com.example.GinumApps.model.AppUser;
import com.example.GinumApps.model.Company;
import com.example.GinumApps.repository.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AppUserRoleSecurityTest {

    private AppUserRepository users;
    private CompanyRepository companies;
    private PasswordEncoder encoder;
    private AppUserService service;

    @BeforeEach
    void setup() {
        users = mock(AppUserRepository.class);
        companies = mock(CompanyRepository.class);
        encoder = mock(PasswordEncoder.class);

        service = new AppUserService(
                users,
                companies,
                mock(EmployeeRepository.class),
                mock(AdminRepository.class),
                encoder
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "SUPER_ADMIN",
        "ROLE_SUPER_ADMIN",
        "super_admin",
        "role_super_admin"
    })
    void blockAdminRoleDuringCreation(String role) {

        Company company = new Company();

        when(companies.findById(1))
                .thenReturn(Optional.of(company));

        AppUserRequestDto request = new AppUserRequestDto();
        request.setEmail("test@example.invalid");
        request.setPassword("UnitTestPassword123!");
        request.setRole(role);

        assertThrows(
                IllegalArgumentException.class,
                () -> service.createUser(1, request)
        );

        verify(users, never()).save(any(AppUser.class));
        verifyNoInteractions(encoder);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "SUPER_ADMIN",
        "ROLE_SUPER_ADMIN",
        "super_admin",
        "role_super_admin"
    })
    void blockAdminRoleDuringAssignment(String role) {

        AppUser existingUser = new AppUser();
        existingUser.setRole("EMPLOYEE");

        when(users.findByEmail("test@example.invalid"))
                .thenReturn(Optional.of(existingUser));

        AppUser request = new AppUser();
        request.setEmail("test@example.invalid");
        request.setRole(role);

        assertThrows(
                IllegalArgumentException.class,
                () -> service.assignUser(1, request)
        );

        assertEquals("EMPLOYEE", existingUser.getRole());

        verify(users, never()).save(any(AppUser.class));
        verifyNoInteractions(encoder);
    }

    @Test
    void allowNormalEmployeeCreation() {

        Company company = new Company();

        when(companies.findById(1))
                .thenReturn(Optional.of(company));

        when(encoder.encode("UnitTestPassword123!"))
                .thenReturn("mock-password-hash");

        when(users.save(any(AppUser.class)))
                .thenAnswer(call -> call.getArgument(0));

        AppUserRequestDto request = new AppUserRequestDto();
        request.setEmail("employee@example.invalid");
        request.setPassword("UnitTestPassword123!");
        request.setRole("EMPLOYEE");

        AppUser result = service.createUser(1, request);

        assertEquals("EMPLOYEE", result.getRole());
        assertEquals(company, result.getCompany());
        assertEquals("mock-password-hash", result.getPassword());

        verify(users).save(any(AppUser.class));
    }

    @Test
    void allowNormalEmployeeRoleAssignment() {

        AppUser existingUser = new AppUser();
        existingUser.setRole("USER");
        existingUser.setCompany(new Company());

        when(users.findByEmail("employee@example.invalid"))
                .thenReturn(Optional.of(existingUser));

        when(users.save(any(AppUser.class)))
                .thenAnswer(call -> call.getArgument(0));

        AppUser request = new AppUser();
        request.setEmail("employee@example.invalid");
        request.setRole("EMPLOYEE");

        AppUser result = service.assignUser(1, request);

        assertEquals("EMPLOYEE", result.getRole());

        verify(users).save(existingUser);
    }
}
