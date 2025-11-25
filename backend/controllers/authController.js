import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import crypto from "crypto";

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET;

// 📧 Email transporter setup
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// 📩 Helper: Send email
const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: `"Hybrid Artistic Engine" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    console.error("Email sending error:", err);
  }
};

// 🧾 Register User
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing)
      return res
        .status(400)
        .json({ error: "User with this email already exists." });

    const hashedPassword = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString("hex");

    await prisma.user.create({
      data: { name, email, password: hashedPassword, verificationToken },
    });

    const verifyLink = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;
    await sendEmail(
      email,
      "Confirm Your Email - Hybrid Artistic Engine",
      `
      <h2>Welcome, ${name}!</h2>
      <p>Thank you for joining <b>Hybrid Artistic Engine</b>.</p>
      <p>Please verify your email by clicking below:</p>
      <a href="${verifyLink}" 
         style="display:inline-block;padding:10px 15px;color:#fff;background-color:#4F46E5;
         text-decoration:none;border-radius:6px;">Verify Email</a>
      <p>If you did not sign up, please ignore this email.</p>
      `
    );

    res.status(201).json({
      message:
        "Registration successful! Please check your email to verify your account.",
    });
  } catch (err) {
    console.error("Registration Error:", err);
    res
      .status(500)
      .json({ error: "Internal server error during registration." });
  }
};

// ✅ Verify Email
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;
    if (!token)
      return res.status(400).json({ error: "Verification token missing." });

    const user = await prisma.user.findUnique({
      where: { verificationToken: token },
    });

    if (!user)
      return res
        .status(400)
        .json({ error: "Invalid or expired verification link." });

    await prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true, verificationToken: null },
    });

    res
      .status(200)
      .json({ message: "Email verified successfully! You can now sign in." });
  } catch (err) {
    console.error("Email Verification Error:", err);
    res.status(500).json({ error: "Error verifying email." });
  }
};

// 🔑 Login User
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
      return res.status(404).json({ error: "No user found with this email." });

    if (!user.isVerified)
      return res
        .status(403)
        .json({ error: "Please verify your email before logging in." });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: "Invalid credentials." });

    // 🧠 JWT Token (valid for 2 hours)
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "2h",
    });

    res.status(200).json({
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified,
      },
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ error: "Internal server error during login." });
  }
};

// 🧠 Forgot Password
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user)
      return res.status(404).json({ error: "No user found with this email." });

    const resetToken = crypto.randomBytes(32).toString("hex");
    const expiry = new Date(Date.now() + 1000 * 60 * 10); // 10 minutes

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiry: expiry },
    });

    const resetLink = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
    await sendEmail(
      email,
      "Password Reset Request",
      `
      <h2>Password Reset</h2>
      <p>You requested a password reset for your account.</p>
      <a href="${resetLink}" 
         style="display:inline-block;padding:10px 15px;color:#fff;background-color:#2563EB;
         text-decoration:none;border-radius:6px;">Reset Password</a>
      <p>This link expires in 10 minutes.</p>
      `
    );

    res.json({ message: "Password reset link sent to your email." });
  } catch (err) {
    console.error("Forgot Password Error:", err);
    res
      .status(500)
      .json({ error: "Internal server error during password reset request." });
  }
};

// 🔁 Reset Password
export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    const user = await prisma.user.findFirst({
      where: { resetToken: token, resetTokenExpiry: { gte: new Date() } },
    });

    if (!user)
      return res.status(400).json({ error: "Invalid or expired reset token." });

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashed, resetToken: null, resetTokenExpiry: null },
    });

    res.json({ message: "Password reset successfully! You can now sign in." });
  } catch (err) {
    console.error("Reset Password Error:", err);
    res.status(500).json({ error: "Internal server error resetting password." });
  }
};

// 👤 Get Current User Profile (for Dashboard)
export const getUserProfile = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    // ✅ Check Authorization header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized access — token missing." });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    // ✅ Handle both userId or id
    const userId = decoded.userId || decoded.id;
    if (!userId) {
      return res.status(400).json({ error: "Invalid token payload." });
    }

    // ✅ Ensure userId is a number
    const parsedId = parseInt(userId, 10);
    if (isNaN(parsedId)) {
      return res.status(400).json({ error: "Invalid user ID format." });
    }

    // ✅ Fetch user from DB
    const user = await prisma.user.findUnique({
      where: { id: parsedId },
      select: {
        id: true,
        name: true,
        email: true,
        isVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    res.status(200).json(user);
  } catch (err) {
    console.error("Get Profile Error:", err);
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Session expired, please log in again." });
    }
    res.status(401).json({ error: "Invalid or expired token." });
  }
};
