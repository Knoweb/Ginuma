# GINUM System Admin Dashboard

## Overview
Integrated System Admin Dashboard for the existing GINUM accounting system.

## Technologies
- React
- Spring Boot
- Java 21
- MySQL
- Docker
- JWT Authentication

## Features
- System Admin authentication
- Demo request management
- Company registration approval
- Company management
- User management
- Item management
- Subscription monitoring
- System activities
- Notifications
- Dashboard statistics

## Dashboard Route
/super-admin/preview

## Configuration
VITE_ENABLE_SYSTEM_ADMIN_PREVIEW=true
APP_COMPANY_APPROVAL_ENABLED=true
APP_COMPANY_MANAGEMENT_ENABLED=true
APP_USER_MANAGEMENT_ENABLED=true
APP_ITEM_MANAGEMENT_ENABLED=true

Enable these settings only in an approved environment.

## Known Limitations
- Payment processing is not implemented.
- Subscription monitoring is read-only.
- Automatic demo request expiry is not implemented.
- Some activities and notification read states are session-only.
- Final security and regression verification is required.

## Deployment
Requires code review, database backup, staging tests
and approval from the project supervisor.

## Dedicated System Admin Portal and Branding

### Access URLs
- User login: /login
- System Admin login: /login?portal=admin
- System Admin Dashboard: /super-admin/dashboard
- Legacy dashboard: /super-admin/legacy-dashboard

### Feature Configuration
Backend:
APP_SYSTEM_ADMIN_LOGIN_ENABLED=true

Frontend build:
VITE_ENABLE_SYSTEM_ADMIN_LOGIN=true
VITE_ENABLE_SYSTEM_ADMIN_PREVIEW=true

### Brand Identity
- Dark Blue: #1A335A
- Light Blue: #90C8EC
- Black: #000000
- White: #FFFFFF
- Headings: Arvo
- Body: Helvetica font stack
- Existing official GINUM SVG logos

### Verification
- Existing and new administrator login tested.
- Company login and administrator API restrictions tested.
- Automated role security tests completed locally.
- Frontend production build successful.
- Desktop and mobile sidebar appearance checked.

### Deployment
Production activation requires advisor approval.
Administrator MFA, rate limiting, tenant isolation and
full regression testing require further review.
Administrator provisioning is restricted to authorized personnel.
No public administrator registration is provided.


## System Administrator Management

A separate Manage Administrators page is available
within the Administrator account section.

### Features
- Create authorized System Administrator accounts.
- View registered administrators.
- Prevent duplicate administrator and company emails.
- Verify the current administrator password.
- Enforce secure password requirements.
- Store passwords using BCrypt hashing.
- Restrict administrator creation permissions.

### Backend APIs
GET /api/system-admin/administrators/access
GET /api/system-admin/administrators
POST /api/system-admin/administrators

### Configuration
APP_SYSTEM_ADMIN_PROVISIONING_ALLOWED_EMAILS

Configure this variable with approved administrator
email addresses. Account provisioning is disabled
by default.

New administrators do not automatically receive
administrator-creation permission.

Production activation requires company approval,
secure credential delivery and security review.

