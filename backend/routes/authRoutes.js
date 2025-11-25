import express from "express";
import {
  registerUser,
  loginUser,
  verifyEmail,
  forgotPassword,
  resetPassword,
  getUserProfile,
} from "../controllers/authController.js";
import jwt from "jsonwebtoken";

const router = express.Router();

// ✅ JWT verification middleware
const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized access — token missing" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // attach decoded data to request
    next();
  } catch (err) {
    console.error("Token verification failed:", err.message);
    return res.status(403).json({ error: "Invalid or expired token" });
  }
};

// 🧾 Authentication Routes
router.post("/register", registerUser);          // ✅ User signup
router.get("/verify-email", verifyEmail);        // ✅ Email verification link
router.post("/login", loginUser);                // ✅ User login
router.post("/forgot-password", forgotPassword); // ✅ Password reset email
router.post("/reset-password", resetPassword);   // ✅ Reset password via token

// 👤 Protected Route to Get Current User (for Dashboard)
router.get("/me", verifyToken, getUserProfile);  // ✅ Secured with JWT middleware

export default router;
