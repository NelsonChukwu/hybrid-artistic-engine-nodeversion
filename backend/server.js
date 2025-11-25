import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import authRoutes from "./routes/authRoutes.js";
import aiRoutes from "./routes/aiRoutes.js"; // ✅ Import AI sketch route

// 📦 Config
dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// 🧭 Resolve directory path for static files
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 🧩 Routes
app.use("/api/auth", authRoutes); // ✅ Authentication Routes
app.use("/api/ai", aiRoutes);     // ✅ AI Image Sketch Routes

// 🖼️ Serve uploaded sketch images statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ✅ Default Route
app.get("/", (req, res) => {
  res.send("🎨 Hybrid Artistic Engine Backend is running successfully!");
});

// 🚀 Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
