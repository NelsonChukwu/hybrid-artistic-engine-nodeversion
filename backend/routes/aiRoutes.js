// routes/aiRoutes.js
import express from "express";
import multer from "multer";
import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import path from "path";

const router = express.Router();

// 🗂️ Ensure uploads directory exists
const uploadDir = path.resolve("uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// 📸 Configure Multer upload
const upload = multer({ dest: uploadDir });

// 🎨 POST /api/ai/generate-sketch
router.post("/generate-sketch", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    const inputPath = req.file.path;

    // ✅ Prepare form-data to send to FastAPI service
    const formData = new FormData();
    formData.append("image", fs.createReadStream(inputPath));

    // ✅ Call Python FastAPI microservice (port 8000)
    const response = await axios.post(
      "http://127.0.0.1:8000/generate-sketch",
      formData,
      {
        headers: formData.getHeaders(),
        responseType: "arraybuffer", // Binary image data
        timeout: 60000, // 60s timeout in case processing is slow
      }
    );

    // ✅ Save the returned sketch to /uploads
    const outputFileName = `sketch-${Date.now()}.jpg`;
    const outputPath = path.join(uploadDir, outputFileName);
    fs.writeFileSync(outputPath, response.data);

    // 🧹 Delete the original uploaded image
    fs.unlinkSync(inputPath);

    // ✅ Send back the sketch URL to frontend
    res.status(200).json({
      message: "✅ Sketch generated successfully via AI Engine 🎨",
      sketchUrl: `http://localhost:5000/uploads/${outputFileName}`,
    });
  } catch (err) {
    console.error("❌ Sketch Generation Error:", err.message);

    // Handle FastAPI not running or connection refused
    if (err.code === "ECONNREFUSED") {
      return res.status(503).json({
        error:
          "FastAPI sketch server is not reachable. Please make sure it's running on port 8000.",
      });
    }

    res.status(500).json({
      error: "Failed to generate sketch image. Please try again.",
      details: err.message,
    });
  }
});

export default router;
