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
