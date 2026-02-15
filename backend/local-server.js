import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";

dotenv.config();

process.env.JWT_SECRET = process.env.JWT_SECRET || "dev-secret";
process.env.USER_TABLE = process.env.USER_TABLE || "users";
process.env.COMPLAINT_TABLE = process.env.COMPLAINT_TABLE || "complaints";
import { ddb } from "./Shared/db.js";
import { User, Department, Complaint, Citizen, Officer, Admin, Role, Notification, Assignment, ComplaintLog, Team, Category, Feedback, Verification, SystemAudit } from "./Shared/models.js";
// System Version: 1.0.2 - RESTART REQUIRED - Complaint Logic Sync


const seed = async (email, role, name, phone, departmentName = null, teamName = null) => {
  const existing = await User.findOne({ email });
  if (existing) return existing;

  let department = null;
  if (departmentName) {
    department = await Department.findOne({ name: departmentName });
  }

  const hashedPass = await bcrypt.hash("password", 10);
  const userData = {
    userId: `${role.toLowerCase()}-${Date.now()}`,
    name,
    email,
    phone,
    password: hashedPass,
    role,
    departmentId: department?._id || null,
    teamName
  };

  // Create in master User table for Auth
  const user = await User.create(userData);

  // Create in Role-Specific table
  if (role === "CITIZEN") await Citizen.create(userData);
  if (["ADMIN_OFFICER", "FIELD_OFFICER", "WORKER", "STAFF"].includes(role)) await Officer.create(userData);
  if (["SUPER_ADMIN", "ADMIN"].includes(role)) await Admin.create(userData);

  return user;
};

const seedAllData = async () => {
  // 1. Seed Roles with Hierarchy
  const roles = [
    { name: "SUPER_ADMIN", level: 1, description: "Highest authority" },
    { name: "ADMIN", level: 2, description: "Management level" },
    { name: "ADMIN_OFFICER", level: 3, description: "Department oversight" },
    { name: "FIELD_OFFICER", level: 4, description: "Team Lead (Manages Workers/Staff)" },
    { name: "WORKER", level: 5, description: "Execution/Ground Staff" },
    { name: "STAFF", level: 5, description: "Support/Ground Staff" },
    { name: "CITIZEN", level: 6, description: "Public user" }
  ];

  for (const r of roles) {
    await Role.findOneAndUpdate({ name: r.name }, r, { upsert: true });
  }
  // console.log("✓ Roles initialized.");

  // 2. Seed Departments
  // Updated List based on user request
  const departments = [
    { name: "Public Works", description: "Roads, building, bridges, and infrastructure", slaHours: 48 },
    { name: "Water Supply and Drainage", description: "Water supply, leakage, and drainage systems", slaHours: 24 },
    { name: "Electricity and Safety", description: "Power supply, street lights, and electrical safety", slaHours: 12 },
    { name: "Sanitation and Public Health", description: "Garbage, cleaning, and public health issues", slaHours: 24 },
    { name: "Environment and Public Property", description: "Trees, parks, and public property maintenance", slaHours: 72 },
    { name: "Traffic and Public Safety", description: "Traffic signals, signs, and road safety", slaHours: 24 },
    { name: "Civic Control", description: "Nuisance, encroachments, and unauthorized activities", slaHours: 48 }
  ];

  for (const d of departments) {
    await Department.findOneAndUpdate({ name: d.name }, d, { upsert: true });
  }
  // console.log("✓ Departments initialized.");

  // 3. Seed Accounts
  // We need to ensure officers exist for these new departments.
  // We will map old departments to new ones for existing hardcoded users or just create new ones.
  const admin = await seed("admin@demo.com", "SUPER_ADMIN", "Super Admin", "0000000000");

  // Generic officers for new depts
  const officerPW = await seed("officer.pw@demo.com", "ADMIN_OFFICER", "PW Officer", "1110001110", "Public Works");
  const officerWater = await seed("officer.water@demo.com", "ADMIN_OFFICER", "Water Officer", "2220002220", "Water Supply and Drainage");
  const officerElec = await seed("officer.elec@demo.com", "ADMIN_OFFICER", "Electric Officer", "3330003330", "Electricity and Safety");

  await seed("citizen@demo.com", "CITIZEN", "Default Citizen", "1234567890");
  // console.log("✓ Default accounts ready.");

  // 4. Seed Teams (Optional updates, keeping basic)
  const teams = [
    { name: "Team Roads", description: "Road repair team" },
    { name: "Team Water", description: "Pipeline repair team" },
    { name: "Team Electric", description: "Power maintenance team" }
  ];

  for (const t of teams) {
    let deptName = "Public Works";
    if (t.name === "Team Water") deptName = "Water Supply and Drainage";
    if (t.name === "Team Electric") deptName = "Electricity and Safety";

    const dept = await Department.findOne({ name: deptName });
    await Team.findOneAndUpdate(
      { name: t.name },
      { ...t, leaderId: null, departmentId: dept?._id },
      { upsert: true }
    );
  }
  // console.log("✓ Teams initialized.");

  // 5. Seed Categories (The Big List)
  const categoryMap = [
    // PUBLIC WORKS
    { name: "Potholes / Road damage", dept: "Public Works", priority: "HIGH" },
    { name: "Dugged holes after work", dept: "Public Works", priority: "MEDIUM" },
    { name: "Broken footpath", dept: "Public Works", priority: "LOW" },
    { name: "Damaged divider", dept: "Public Works", priority: "MEDIUM" },
    { name: "Illegal speed breakers", dept: "Public Works", priority: "MEDIUM" },
    { name: "Broken manhole cover", dept: "Public Works", priority: "HIGH" },
    { name: "Road sinking", dept: "Public Works", priority: "HIGH" },
    { name: "Construction debris on road", dept: "Public Works", priority: "LOW" },
    { name: "Damaged bridge / culvert", dept: "Public Works", priority: "HIGH" },

    // WATER SUPPLY and DRAINAGE
    { name: "Water leakage pipeline", dept: "Water Supply and Drainage", priority: "HIGH" },
    { name: "No water supply", dept: "Water Supply and Drainage", priority: "HIGH" },
    { name: "Low water pressure", dept: "Water Supply and Drainage", priority: "MEDIUM" },
    { name: "Dirty water supply", dept: "Water Supply and Drainage", priority: "HIGH" },
    { name: "Drain blockage", dept: "Water Supply and Drainage", priority: "HIGH" },
    { name: "Sewer overflow", dept: "Water Supply and Drainage", priority: "HIGH" },
    { name: "Open drainage", dept: "Water Supply and Drainage", priority: "HIGH" },
    { name: "Water logging", dept: "Water Supply and Drainage", priority: "MEDIUM" },
    { name: "Broken drainage cover", dept: "Water Supply and Drainage", priority: "HIGH" },
    { name: "Borewell malfunction", dept: "Water Supply and Drainage", priority: "MEDIUM" },

    // ELECTRICITY and SAFETY
    { name: "Street light not working", dept: "Electricity and Safety", priority: "MEDIUM" },
    { name: "Hanging electric wires", dept: "Electricity and Safety", priority: "HIGH" },
    { name: "Electric pole damaged", dept: "Electricity and Safety", priority: "HIGH" },
    { name: "Spark from transformer", dept: "Electricity and Safety", priority: "HIGH" },
    { name: "Open electric box", dept: "Electricity and Safety", priority: "HIGH" },
    { name: "Cable fallen on road", dept: "Electricity and Safety", priority: "HIGH" },
    { name: "Power fluctuation", dept: "Electricity and Safety", priority: "MEDIUM" },
    { name: "Transformer overheating", dept: "Electricity and Safety", priority: "HIGH" },

    // SANITATION and PUBLIC HEALTH
    { name: "Garbage not collected", dept: "Sanitation and Public Health", priority: "HIGH" },
    { name: "Overflowing dustbin", dept: "Sanitation and Public Health", priority: "MEDIUM" },
    { name: "Dead animal on road", dept: "Sanitation and Public Health", priority: "HIGH" },
    { name: "Mosquito breeding water", dept: "Sanitation and Public Health", priority: "HIGH" },
    { name: "Public toilet dirty", dept: "Sanitation and Public Health", priority: "MEDIUM" },
    { name: "Sweeping not done", dept: "Sanitation and Public Health", priority: "LOW" },
    { name: "Waste dumping in open area", dept: "Sanitation and Public Health", priority: "MEDIUM" },
    { name: "Bad smell / sewage smell", dept: "Sanitation and Public Health", priority: "MEDIUM" },

    // ENVIRONMENT and PUBLIC PROPERTY
    { name: "Tree fallen / dangerous tree", dept: "Environment and Public Property", priority: "HIGH" },
    { name: "Tree cutting complaint", dept: "Environment and Public Property", priority: "MEDIUM" },
    { name: "Park maintenance issue", dept: "Environment and Public Property", priority: "LOW" },
    { name: "Broken benches", dept: "Environment and Public Property", priority: "LOW" },
    { name: "Encroachment on public land", dept: "Environment and Public Property", priority: "HIGH" },
    { name: "Damaged public wall/property", dept: "Environment and Public Property", priority: "MEDIUM" },

    // TRAFFIC and PUBLIC SAFETY
    { name: "Signal not working", dept: "Traffic and Public Safety", priority: "HIGH" },
    { name: "Missing road sign", dept: "Traffic and Public Safety", priority: "MEDIUM" },
    { name: "Zebra crossing faded", dept: "Traffic and Public Safety", priority: "LOW" },
    { name: "Illegal parking", dept: "Traffic and Public Safety", priority: "MEDIUM" },
    { name: "Accident-prone area request", dept: "Traffic and Public Safety", priority: "MEDIUM" },
    { name: "School zone safety issue", dept: "Traffic and Public Safety", priority: "HIGH" },

    // CIVIC CONTROL
    { name: "Stray animals", dept: "Civic Control", priority: "MEDIUM" },
    { name: "Noise pollution", dept: "Civic Control", priority: "MEDIUM" },
    { name: "Water tanker complaint", dept: "Civic Control", priority: "MEDIUM" },
    { name: "Street vendor obstruction", dept: "Civic Control", priority: "LOW" },
    { name: "Unauthorized construction", dept: "Civic Control", priority: "HIGH" }
  ];

  for (const cat of categoryMap) {
    const dept = await Department.findOne({ name: cat.dept });
    if (dept) {
      await Category.findOneAndUpdate(
        { name: cat.name, departmentId: dept._id },
        { name: cat.name, departmentId: dept._id, priority: cat.priority },
        { upsert: true }
      );
    }
  }
  // console.log("✓ Categories initialized.");

  // 6. "Touch" Logs and Notifications
  if (admin) {
    const logCount = await ComplaintLog.countDocuments();
    if (logCount === 0) {
      await ComplaintLog.create({
        complaintId: new mongoose.Types.ObjectId(),
        status: "PENDING",
        updatedBy: admin.userId,
        message: "System logs initialized."
      });
    }

    const notifCount = await Notification.countDocuments();
    if (notifCount === 0) {
      await Notification.create({
        userId: admin._id,
        title: "System Ready",
        message: "Welcome to the modernized GMS System.",
        read: false
      });
    }
  }
  // console.log("✓ System collections touching completed.");
};


const startup = async () => {
  try {
    // Ensure DB is connected
    if (mongoose.connection.readyState !== 1) {
      await new Promise((resolve) => mongoose.connection.once("connected", resolve));
    }

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();

    // Seed initial data if needed
    await seedAllData();
    console.log("Connected to MongoDB (GMS)");

  } catch (err) {
    // Silently handle
  }
};

// Initiate startup
startup();

const app = express();
app.use(cors());
app.use(express.json({ limit: "50mb" }));

const sseClients = new Set();
const broadcast = (event, data) => {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
};

const getAuthToken = (req) => {
  const auth = req.headers?.authorization || req.headers?.Authorization;
  if (!auth) return null;
  return auth.replace("Bearer ", "");
};

const invokeLambda = async (lambdaModulePath, req, extraEvent = {}) => {
  const mod = await import(lambdaModulePath);

  const event = {
    headers: req.headers,
    body: req.body ? JSON.stringify(req.body) : null,
    queryStringParameters: req.query,
    httpMethod: req.method,
    path: req.path,
    ...extraEvent,
  };

  const result = await mod.handler(event);
  const statusCode = result?.statusCode ?? 200;
  const body = result?.body ? JSON.parse(result.body) : null;
  return { statusCode, body, headers: result?.headers };
};

app.get("/health", (_req, res) => res.json({ ok: true }));

app.get("/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sseClients.add(res);
  res.write(`event: ready\ndata: {}\n\n`);

  req.on("close", () => {
    sseClients.delete(res);
  });
});

app.post("/register", async (req, res) => {
  const out = await invokeLambda("./Lambda/Auth/CreateUser.js", req);
  if (out.statusCode < 400) broadcast("user_created", out.body);
  res.status(out.statusCode).json(out.body);
});

app.get("/users/profile", async (req, res) => {
  const token = getAuthToken(req);
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  try {
    const jwt = (await import("jsonwebtoken")).default;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const out = await invokeLambda("./Lambda/users/getProfile.js", req, {
      user: decoded
    });
    res.status(out.statusCode).json(out.body);
  } catch (e) {
    res.status(401).json({ error: "Invalid Token" });
  }
});

app.patch("/users/profile", async (req, res) => {
  const token = getAuthToken(req);
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  // Verify token to get userId
  try {
    const jwt = (await import("jsonwebtoken")).default;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Pass user info to lambda
    const out = await invokeLambda("./Lambda/users/updateProfile.js", req, {
      user: decoded
    });

    if (out.statusCode === 200) {
      broadcast("profile_updated", { userId: decoded.userId, user: out.body.user });
    }

    res.status(out.statusCode).json(out.body);
  } catch (e) {
    res.status(401).json({ error: "Invalid Token" });
  }
});

app.post("/login", async (req, res) => {
  const out = await invokeLambda("./Lambda/Auth/loginUser.js", req);
  res.status(out.statusCode).json(out.body);
});

app.get("/verify", async (req, res) => {
  const out = await invokeLambda("./Lambda/Auth/verifyToken.js", req);
  res.status(out.statusCode).json(out.body);
});

app.post("/complaints", async (req, res) => {
  const out = await invokeLambda("./Lambda/fileComplaints.js", req);
  if (out.statusCode < 400) broadcast("complaint_created", out.body);
  res.status(out.statusCode).json(out.body);
});

app.get("/complaints/track", async (req, res) => {
  const out = await invokeLambda("./Lambda/trackComplaint.js", req);
  res.status(out.statusCode).json(out.body);
});

app.get("/complaints/my", async (req, res) => {
  const out = await invokeLambda("./Lambda/complaints/getMyComplaints.js", req);
  res.status(out.statusCode).json(out.body);
});

app.get("/complaints/assigned", async (req, res) => {
  const out = await invokeLambda("./Lambda/complaints/getAssignedComplaints.js", req);
  res.status(out.statusCode).json(out.body);
});

app.patch("/complaints/:complaintId/status", async (req, res) => {
  const out = await invokeLambda("./Lambda/complaints/updateComplaintStatus.js", req, {
    pathParameters: { complaintId: req.params.complaintId },
  });
  if (out.statusCode < 400) broadcast("complaint_updated", { complaintId: req.params.complaintId, ...out.body });
  res.status(out.statusCode).json(out.body);
});

app.get("/admin/users", async (req, res) => {
  const out = await invokeLambda("./Lambda/admin/getAllUsers.js", req);
  res.status(out.statusCode).json(out.body);
});

app.post("/admin/users", async (req, res) => {
  const out = await invokeLambda("./Lambda/admin/addStaff.js", req);
  res.status(out.statusCode).json(out.body);
});

app.get("/admin/complaints", async (req, res) => {
  const out = await invokeLambda("./Lambda/complaints/getAllComplaints.js", req);
  res.status(out.statusCode).json(out.body);
});

app.post("/admin/complaints/:complaintId/close", async (req, res) => {
  const out = await invokeLambda("./Lambda/complaints/closeComplaint.js", req, {
    pathParameters: { complaintId: req.params.complaintId },
  });
  if (out.statusCode < 400) broadcast("complaint_closed", { complaintId: req.params.complaintId });
  res.status(out.statusCode).json(out.body);
});

// Departments
app.get("/departments", async (req, res) => {
  const out = await invokeLambda("./Lambda/departments/getDepartments.js", req);
  res.status(out.statusCode).json(out.body);
});

// Categories
app.get("/categories", async (req, res) => {
  const out = await invokeLambda("./Lambda/categories/getCategories.js", req);
  res.status(out.statusCode).json(out.body);
});

app.get("/categories/:departmentId", async (req, res) => {
  const out = await invokeLambda("./Lambda/categories/getCategories.js", req, {
    queryStringParameters: { departmentId: req.params.departmentId },
  });
  res.status(out.statusCode).json(out.body);
});

// Teams
app.get("/teams", async (req, res) => {
  const out = await invokeLambda("./Lambda/teams/getTeams.js", req);
  res.status(out.statusCode).json(out.body);
});

// Notifications
app.get("/notifications", async (req, res) => {
  const out = await invokeLambda("./Lambda/notifications/getNotifications.js", req);
  res.status(out.statusCode).json(out.body);
});

app.patch("/notifications/:notificationId/read", async (req, res) => {
  const out = await invokeLambda("./Lambda/notifications/markAsRead.js", req, {
    pathParameters: { notificationId: req.params.notificationId },
  });
  res.status(out.statusCode).json(out.body);
});

app.patch("/notifications/read-all", async (req, res) => {
  const out = await invokeLambda("./Lambda/notifications/markAsRead.js", req);
  res.status(out.statusCode).json(out.body);
});

// Assignments
app.post("/complaints/:complaintId/assign", async (req, res) => {
  const out = await invokeLambda("./Lambda/complaints/assignComplaint.js", req, {
    pathParameters: { complaintId: req.params.complaintId },
  });
  if (out.statusCode < 400) broadcast("complaint_assigned", { complaintId: req.params.complaintId, ...out.body });
  res.status(out.statusCode).json(out.body);
});

// Claim complaint
app.post("/complaints/:complaintId/claim", async (req, res) => {
  const out = await invokeLambda("./Lambda/complaints/claimComplaint.js", req, {
    pathParameters: { complaintId: req.params.complaintId },
  });
  if (out.statusCode < 400) broadcast("complaint_claimed", { complaintId: req.params.complaintId, ...out.body });
  res.status(out.statusCode).json(out.body);
});

// Feedback
app.post("/feedback", async (req, res) => {
  const out = await invokeLambda("./Lambda/feedback/submitFeedback.js", req);
  res.status(out.statusCode).json(out.body);
});

app.get("/feedback", async (req, res) => {
  const out = await invokeLambda("./Lambda/feedback/getFeedback.js", req);
  res.status(out.statusCode).json(out.body);
});

// Analytics
app.get("/admin/analytics", async (req, res) => {
  const out = await invokeLambda("./Lambda/admin/getAnalytics.js", req);
  res.status(out.statusCode).json(out.body);
});


const startServer = (port) => {
  const server = app.listen(port, () => {
    console.log(`Backend running on http://localhost:${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`Port ${port} is busy, trying ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error("Server error:", err);
    }
  });
};

const initialPort = Number(process.env.PORT || 4001);
startServer(initialPort);
