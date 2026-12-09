# Task 6-admin-views - Admin View Components

**Agent**: admin-views
**Date**: 2026-05-25
**Status**: COMPLETED

## Summary

Created four comprehensive admin view components for the Medassist medical application. Each component is a 'use client' React component with proper TypeScript typing, shadcn/ui components, emerald-themed styling, loading/error states, and toast notifications.

## Files Created

1. `/src/components/medassist/admin/Dashboard.tsx` (130 lines)
2. `/src/components/medassist/admin/UserManagement.tsx` (340 lines)
3. `/src/components/medassist/admin/VideoManagement.tsx` (320 lines)
4. `/src/components/medassist/admin/ConfigPanel.tsx` (380 lines)

## Detailed Implementation

### Dashboard.tsx
- `DashboardStats` interface with 6 numeric fields
- `StatCard` sub-component with icon, colored background, title, and value
- Parallel data fetching via `Promise.all` from 5 API endpoints
- Nurses count derived from users filter (role === 'ENFERMERO')
- Today/tomorrow date calculation for appointment filtering
- Responsive grid: `sm:grid-cols-2 lg:grid-cols-3`
- Color scheme per card: emerald, teal, cyan, amber, green, lime

### UserManagement.tsx
- Full CRUD implementation mapped to /api/users
- `UserData` interface matching API response (with doctor/nurse relations)
- `UserFormData` interface for form state management
- Search filter: matches against name, lastName, email (case-insensitive)
- Role filter: Select dropdown with "all" option
- Create dialog: email, password (required), name, lastName, role, active
- Edit dialog: pre-fills from selected user, password optional
- MEDICO role: conditional section with specialty, licenseNumber, officeNumber
- Delete: confirmation dialog with destructive variant button
- Role badges: ADMIN=default, OPERADOR=secondary, MEDICO/ENFERMERO=outline

### VideoManagement.tsx
- Fetches all videos via `/api/videos?active=all`
- Sorted by order field before rendering
- Up/down reorder: swaps order values between adjacent videos via parallel PUT requests
- Inline active toggle: Switch component that PUTs to update active field
- Create dialog: title, url, order (auto-set to videos.length), active
- Edit dialog: pre-fills from selected video
- Delete confirmation dialog with AlertTriangle icon
- Empty state with Video icon and message
- URL column truncated with max-w and truncate class

### ConfigPanel.tsx
- Three sections in separate Card components:
  1. **Horarios de Médicos** (emerald icon)
     - Schedule table: doctor name, day (Spanish Badge), start/end time with Clock icons
     - Create dialog: doctor Select (from /api/doctors), day Select (0-6 Spanish), time inputs
     - Delete per row
  2. **Recordatorios de Turnos** (amber icon)
     - POST to /api/send-reminders
     - Results display: date Badge, sent/logged counts, scrollable per-patient status list
  3. **Lista Diaria de Pacientes** (teal icon)
     - GET /api/daily-list
     - Table: time, patient name, DNI, professional (+ specialty), status Badge
- Day names mapping: 0=Domingo through 6=Sábado

## Validation
- `bun run lint` passes with zero errors
- Dev server compiles successfully
- All components use proper TypeScript interfaces
- All API calls use relative paths (no absolute URLs)
- Toast notifications for all success/error cases
- Loading states with Loader2 spinners on all async operations
