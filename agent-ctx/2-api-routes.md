# Task 2-api-routes - API Routes Agent

## Task Summary
Created all 12 API route files for the Medassist medical application.

## Files Created

### 1. `/src/app/api/users/route.ts`
- **GET**: List all users with optional `role` filter query param, includes doctor/nurse relations, strips passwords from response
- **POST**: Create user with bcrypt password hashing, auto-creates Doctor record for MEDICO role (with specialty, licenseNumber, officeNumber) and Nurse record for ENFERMERO role
- **PUT**: Update user by id in body, supports updating password (re-hashes), and doctor-specific fields (specialty, licenseNumber, officeNumber)
- **DELETE**: Delete user by id query param

### 2. `/src/app/api/patients/route.ts`
- **GET**: List patients with optional `search` (name/dni) and `dni` filter query params
- **POST**: Create patient, auto-creates ClinicalHistory record
- **PUT**: Update patient by id in body
- **DELETE**: Delete patient by id query param

### 3. `/src/app/api/doctors/route.ts`
- **GET**: List all doctors with user info (name, lastName, email, active), specialty, and schedules. Optional `specialty` filter.

### 4. `/src/app/api/schedules/route.ts`
- **GET**: List schedules with optional `doctorId` filter, includes doctor user info
- **POST**: Create schedule (doctorId, dayOfWeek 0-6, startTime, endTime)
- **PUT**: Update schedule by id in body
- **DELETE**: Delete schedule by id query param

### 5. `/src/app/api/appointments/route.ts`
- **GET**: List appointments with patient and doctor/nurse info, supports filters: doctorId, nurseId, date (YYYY-MM-DD), status
- **POST**: Create appointment (patientId, doctorId or nurseId, date, time, status defaults to PENDING)
- **PUT**: Update appointment by id in body
- **DELETE**: Delete appointment by id query param

### 6. `/src/app/api/clinical-history/route.ts`
- **GET**: Get clinical history for a patient by patientId query param, includes all entries sorted by date desc
- **POST**: Add entry to clinical history (patientId, notes, specialty, doctorLastName), auto-sets date to now and time to current time

### 7. `/src/app/api/videos/route.ts`
- **GET**: List all active videos ordered by order field, optional `active` query param
- **POST**: Create video (title, url, order, active)
- **PUT**: Update video by id in body
- **DELETE**: Delete video by id query param

### 8. `/src/app/api/call-patient/route.ts`
- **POST**: Create waiting room call (patientName, officeNumber), saves to WaitingRoomCall table

### 9. `/src/app/api/waiting-room-calls/route.ts`
- **GET**: Get the most recent 10 calls ordered by calledAt desc

### 10. `/src/app/api/daily-list/route.ts`
- **GET**: Get list of patients with appointments for tomorrow (or specific date via `date` query param). Returns patient name, time, doctor name, specialty.

### 11. `/src/app/api/send-reminders/route.ts`
- **POST**: Send email reminders to patients with appointments tomorrow. Uses z-ai-web-dev-sdk to generate professional email content via chat completions. Falls back to logging if SDK is unavailable.

### 12. `/src/app/api/seed/route.ts`
- **POST**: Seed the database with sample data:
  - 1 Admin (admin@medassist.com / admin123)
  - 1 Operator (operador@medassist.com / oper123)
  - 3 Doctors (Cardiología, Dermatología, Pediatría) with Mon-Fri schedules
  - 2 Nurses
  - 5 Patients with clinical histories
  - Sample appointments for today and tomorrow
  - Sample clinical history entry, waiting room calls, and video

## Validation
- All routes pass `bun run lint` with zero errors
- All routes tested via curl and return proper JSON responses
- Seed endpoint successfully populates all data
- Proper HTTP status codes used (200, 201, 400, 404, 409, 500)
- Proper error handling with try/catch in all handlers
