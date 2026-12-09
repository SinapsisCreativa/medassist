# Task 2-socket-service - Socket.io Call Service

**Agent**: socket-service
**Task ID**: 2-socket-service
**Date**: 2026-05-25
**Status**: COMPLETED

## What Was Done

### 1. Created `/home/z/my-project/mini-services/call-service/package.json`
- Name: `call-service`, version: `1.0.0`
- Dev script: `bun --hot index.ts` (supports hot reload)
- Dependency: `socket.io@^4.8.3`

### 2. Created `/home/z/my-project/mini-services/call-service/index.ts`
Socket.io server implementation with the following features:

#### Server Configuration
- HTTP server created with `createServer()` from Node.js `http` module
- Socket.io server attached with:
  - `path: "/"` - Required for Caddy gateway forwarding
  - CORS: origin `*`, methods `GET` and `POST`
  - `pingTimeout: 60000`, `pingInterval: 25000`

#### Client Role Management
- Two Sets track connected clients: `waitingRoomClients` and `doctorClients`
- Clients emit `"identify"` with `{ role: "doctor" | "waiting-room" }`
- Server stores role in `socket.data.role` and emits `"identified"` acknowledgment

#### Patient Calling Flow
1. Doctor client emits `"call-patient"` with `{ patientName, officeNumber }`
2. Server validates:
   - Caller must have `role === "doctor"`
   - Both `patientName` and `officeNumber` are required
3. Server broadcasts `"patient-called"` to all waiting-room clients with `{ patientName, officeNumber, calledAt }`
4. Server sends `"call-confirmed"` back to the doctor

#### Keep-Alive
- `setInterval` emits `"ping"` event every 25 seconds with `{ timestamp }`

#### Graceful Shutdown
- SIGTERM and SIGINT handlers clear the ping timer, close Socket.io, and close the HTTP server

### 3. Installed Dependencies
- Ran `bun install` in the call-service directory
- `socket.io@4.8.3` installed successfully

### 4. Started the Service
- Used double-fork technique to reparent process to PID 1 (init)
- This ensures the service survives shell session cleanup
- Service running on port 3003, verified via Socket.io polling transport

### Frontend Integration Guide
```typescript
import { io } from "socket.io-client";

// Connect via Caddy gateway
const socket = io("/?XTransformPort=3003", {
  transports: ["websocket", "polling"],
});

// Waiting room client
socket.emit("identify", { role: "waiting-room" });
socket.on("patient-called", (data) => {
  console.log(`${data.patientName} → Office ${data.officeNumber}`);
});

// Doctor client
socket.emit("identify", { role: "doctor" });
socket.emit("call-patient", { patientName: "John", officeNumber: "301" });
socket.on("call-confirmed", (data) => { /* call acknowledged */ });
socket.on("error", (data) => { /* data.message */ });
```
