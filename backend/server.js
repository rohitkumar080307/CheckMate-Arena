
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

const connectDB = require("./config/db");
const User = require("./models/User");
const registerGameSockets = require("./sockets/gameSocket");

dotenv.config();

const app = express();
const httpServer = http.createServer(app);

const CLIENT_URLS = [
  ...new Set([
    ...(process.env.CLIENT_URL || "")
      .split(",")
      .map((url) => url.trim())
      .filter(Boolean),
    "http://localhost:5173",
  ]),
];

const corsOptions = {
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
  origin(origin, callback) {
    if (
      !origin ||
      CLIENT_URLS.includes(origin) ||
      /^https:\/\/.*\.vercel\.app$/.test(origin)
    ) {
      return callback(null, true);
    }

    return callback(new Error("Origin is not allowed by CORS"));
  },
};

// Express middleware
app.options(/.*/, cors(corsOptions));
app.use(cors(corsOptions));

app.use(express.json());

// Existing authentication routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/stats", require("./routes/statsRoutes"));

// Health check
app.get("/", (req, res) => {
  res.json({
    message: "CheckMate Arena API is running",
  });
});

// Socket.IO setup
const io = new Server(httpServer, {
  cors: corsOptions,
});

// Authenticate every socket connection
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.id);

    if (!user) {
      return next(new Error("User not found"));
    }

    socket.userId = user._id.toString();
    socket.username = user.username;

    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});

// Register multiplayer events
registerGameSockets(io);

const startServer = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI must be configured");
  }

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET must be configured");
  }

  if (process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters");
  }

  await connectDB();

  const port = Number(process.env.PORT || 5000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid TCP port");
  }

  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`Server running on port ${port}`);
    console.log("Socket.IO multiplayer is ready");
  });
};

startServer().catch((error) => {
  console.error("Server startup failed:", error.message);
  process.exitCode = 1;
});
