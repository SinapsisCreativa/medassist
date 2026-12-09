import { createServer } from "http";
import { Server } from "socket.io";

const PORT = 3003;

const httpServer = createServer();

const io = new Server(httpServer, {
  // DO NOT change the path, it is used by Caddy to forward the request to the correct port
  path: "/",
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Track clients by their role
const waitingRoomClients = new Set<string>();
const doctorClients = new Set<string>();

// Periodic ping to keep connections alive
const PING_INTERVAL = 25_000; // 25 seconds

const pingTimer = setInterval(() => {
  io.emit("ping", { timestamp: new Date().toISOString() });
}, PING_INTERVAL);

io.on("connection", (socket) => {
  console.log(`[call-service] Client connected: ${socket.id}`);

  // Client identifies their role
  socket.on("identify", (data: { role: "doctor" | "waiting-room" }) => {
    const { role } = data;

    if (role === "doctor") {
      doctorClients.add(socket.id);
      console.log(`[call-service] Doctor registered: ${socket.id}`);
    } else if (role === "waiting-room") {
      waitingRoomClients.add(socket.id);
      console.log(`[call-service] Waiting room registered: ${socket.id}`);
    } else {
      console.warn(`[call-service] Unknown role "${role}" from ${socket.id}`);
      return;
    }

    socket.data.role = role;

    // Acknowledge the identification
    socket.emit("identified", { role, socketId: socket.id });
  });

  // Doctor calls a patient
  socket.on(
    "call-patient",
    (data: { patientName: string; officeNumber: string }) => {
      const { patientName, officeNumber } = data;

      // Only doctors can call patients
      if (socket.data.role !== "doctor") {
        socket.emit("error", { message: "Only doctors can call patients" });
        return;
      }

      if (!patientName || !officeNumber) {
        socket.emit("error", {
          message: "patientName and officeNumber are required",
        });
        return;
      }

      const calledAt = new Date().toISOString();

      console.log(
        `[call-service] Patient called: ${patientName} to office ${officeNumber} at ${calledAt}`
      );

      // Broadcast to all waiting-room clients
      for (const clientId of waitingRoomClients) {
        io.to(clientId).emit("patient-called", {
          patientName,
          officeNumber,
          calledAt,
        });
      }

      // Acknowledge back to the doctor
      socket.emit("call-confirmed", {
        patientName,
        officeNumber,
        calledAt,
      });
    }
  );

  // Handle disconnect
  socket.on("disconnect", (reason) => {
    console.log(
      `[call-service] Client disconnected: ${socket.id} (${reason})`
    );

    waitingRoomClients.delete(socket.id);
    doctorClients.delete(socket.id);
  });

  socket.on("error", (error) => {
    console.error(`[call-service] Socket error (${socket.id}):`, error);
  });
});

httpServer.listen(PORT, () => {
  console.log(`[call-service] Socket.io server running on port ${PORT}`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("[call-service] Received SIGTERM signal, shutting down...");
  clearInterval(pingTimer);
  io.close();
  httpServer.close(() => {
    console.log("[call-service] Server closed");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("[call-service] Received SIGINT signal, shutting down...");
  clearInterval(pingTimer);
  io.close();
  httpServer.close(() => {
    console.log("[call-service] Server closed");
    process.exit(0);
  });
});
