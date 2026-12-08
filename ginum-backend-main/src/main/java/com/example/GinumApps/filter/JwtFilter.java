package com.example.GinumApps.filter;

import com.example.GinumApps.util.JwtUtil;
import com.example.GinumApps.service.CompanyRegistrationReviewService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

@Component
public class JwtFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;

    private final CompanyRegistrationReviewService registrationReviewService;

    public JwtFilter(JwtUtil jwtUtil, CompanyRegistrationReviewService registrationReviewService) {
        this.jwtUtil = jwtUtil;
        this.registrationReviewService = registrationReviewService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();
        if (path.startsWith("/api/auth/login") ||
                path.startsWith("/api/auth/forgot-password") ||
                path.startsWith("/api/auth/reset-password") ||
                path.startsWith("/api/companies/register") ||
                path.startsWith("/api/countries") ||
                path.startsWith("/api/currencies") ||
                path.startsWith("/api/demo/seed") ||
                path.startsWith("/api/demo/reconcile") ||
                path.startsWith("/api/demo/fresh-excel-reset") ||
                path.startsWith("/api/demo/reset-excel-demo") ||
                path.startsWith("/api/demo/excel-phase1") ||
                path.startsWith("/api/demo/excel-phase2") ||
                path.startsWith("/api/demo/excel-fix-visibility")) {

            filterChain.doFilter(request, response);
            return;
        }

        String token = null;

        final String authorizationHeader = request.getHeader("Authorization");
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            token = authorizationHeader.substring(7);
        }

        if (token == null && request.getCookies() != null) {
            for (jakarta.servlet.http.Cookie cookie : request.getCookies()) {
                if ("jwt".equals(cookie.getName())) {
                    token = cookie.getValue();
                    break;
                }
            }
        }

        if (token != null) {

            if (jwtUtil.validateToken(token)) {
                String username = jwtUtil.extractUsername(token);
                String role = jwtUtil.extractRole(token);

                if (username != null && role != null && SecurityContextHolder.getContext().getAuthentication() == null
                        && registrationReviewService.allowsExistingToken(username)) {
                    UsernamePasswordAuthenticationToken authenticationToken =
                            new UsernamePasswordAuthenticationToken(
                                    username,
                                    null,
                                    Collections.singletonList(new SimpleGrantedAuthority(role))
                            );
                    authenticationToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authenticationToken);
                }
            }
        }

        filterChain.doFilter(request, response);
    }
}
