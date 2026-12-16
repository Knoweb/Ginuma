# GINUM UI Architecture

## Technology Stack

- React
- Tailwind CSS
- Vite
- PostCSS
- Lucide React
- React Icons
- SweetAlert2

## Folder Structure

| Folder | Responsibility |
|---|---|
| branding | Brand logos and branding styles |
| components | Reusable UI components |
| icons | Centralized icon exports |
| layouts | Shared layout components |
| styles | Global, component and responsive styles |
| theme | Tailwind theme configuration |
| tokens | Shared design variables |

## Design Tokens

- colors.css: Brand color variables
- typography.css: Font variables
- spacing.css: Shared spacing variables
- borders.css: Border radius variables
- shadows.css: Shared shadow variables

## Reusable Components

- Button
- Input
- Card
- Table
- Badge
- Alert
- Dialog
- BrandLogo
- PageHeader

## Development Guidelines

- Reuse existing UI components where appropriate.
- Use centralized brand colors and design tokens.
- Preserve semantic status colors.
- Keep business logic inside feature modules.
- Preserve existing API and authentication behavior.
- Maintain compatibility with existing component imports.
- Verify production builds before submitting changes.

## Migration Scope

Shared UI resources have been centralized.
Selected business modules use reusable React components.
Feature-specific styles and components remain where appropriate.
Remaining hardcoded values can be migrated incrementally.

## Verification

- Production build passed.
- Git whitespace verification passed.
- Landing page and System Admin Dashboard rendered successfully.
- Application functionality was reported as working during local testing.

No backend or database schema changes are included in this refactor.
