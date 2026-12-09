package com.example.GinumApps.service;

import com.example.GinumApps.dto.SystemAdministratorDtos.Account;
import com.example.GinumApps.dto.SystemAdministratorDtos.CreateRequest;
import com.example.GinumApps.model.Admin;
import com.example.GinumApps.repository.AdminRepository;
import com.example.GinumApps.repository.AppUserRepository;
import com.example.GinumApps.repository.CompanyRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class SystemAdministratorService {
    private final AdminRepository admins;
    private final AppUserRepository users;
    private final CompanyRepository companies;
    private final PasswordEncoder encoder;
    private final Set<String> allowedEmails;

    public SystemAdministratorService(AdminRepository admins, AppUserRepository users,
            CompanyRepository companies, PasswordEncoder encoder,
            @Value("${APP_SYSTEM_ADMIN_PROVISIONING_ALLOWED_EMAILS:}") String allowedEmails) {
        this.admins = admins;
        this.users = users;
        this.companies = companies;
        this.encoder = encoder;
        this.allowedEmails = Arrays.stream(allowedEmails.split(","))
                .map(SystemAdministratorService::normalizeEmail)
                .filter(s -> !s.isEmpty()).collect(Collectors.toUnmodifiableSet());
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static boolean isSystemAdmin(Admin admin) {
        return "SUPER_ADMIN".equals(admin.getRole()) || "ROLE_SUPER_ADMIN".equals(admin.getRole());
    }

    private Optional<Admin> authorizedActor(Authentication actor) {
        if (actor == null || !actor.isAuthenticated() || actor.getName() == null
                || !actor.getAuthorities().stream().anyMatch(a -> "ROLE_SUPER_ADMIN".equals(a.getAuthority()))
                || !allowedEmails.contains(normalizeEmail(actor.getName()))) {
            return Optional.empty();
        }
        Optional<Admin> admin = admins.findByEmail(actor.getName()).filter(SystemAdministratorService::isSystemAdmin);
        if (admin.isEmpty() || users.findByEmailIgnoreCase(actor.getName()).isPresent()
                || companies.findByEmailIgnoreCase(actor.getName()).isPresent()) {
            return Optional.empty();
        }
        return admin;
    }

    public boolean canManage(Authentication actor) {
        return authorizedActor(actor).isPresent();
    }

    private Admin requireManager(Authentication actor) {
        return authorizedActor(actor).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.FORBIDDEN, "Administrator management access denied."));
    }

    @Transactional(readOnly = true)
    public List<Account> list(Authentication actor) {
        requireManager(actor);
        return admins.findAll(Sort.by("id")).stream()
                .filter(SystemAdministratorService::isSystemAdmin)
                .map(SystemAdministratorService::response).toList();
    }

    @Transactional
    public Account create(Authentication actor, CreateRequest input) {
        Admin manager = requireManager(actor);
        if (!encoder.matches(input.currentPassword(), manager.getPassword())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator verification failed.");
        }
        String email = normalizeEmail(input.email());
        String name = input.name().trim();
        String password = input.password();
        if (name.isEmpty() || password.isBlank() || password.length() < 16
                || password.getBytes(StandardCharsets.UTF_8).length > 72
                || password.equals(input.currentPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Use a distinct password of at least 16 characters and at most 72 UTF-8 bytes.");
        }
        if (admins.existsByEmailIgnoreCase(email) || users.findByEmailIgnoreCase(email).isPresent()
                || companies.findByEmailIgnoreCase(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email address is already registered.");
        }
        Admin admin = new Admin();
        admin.setAdmin_name(name);
        admin.setEmail(email);
        admin.setRole("SUPER_ADMIN");
        admin.setPassword(encoder.encode(password));
        try {
            return response(admins.saveAndFlush(admin));
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Account could not be created due to a data conflict.");
        }
    }

    private static Account response(Admin admin) {
        return new Account(admin.getId(), admin.getAdmin_name(), admin.getEmail(), "SUPER_ADMIN");
    }
}
