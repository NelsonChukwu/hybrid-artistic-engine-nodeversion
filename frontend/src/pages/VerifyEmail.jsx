import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("Verifying your email...");

  useEffect(() => {
    const token = params.get("token");
    if (!token) {
      setStatus("Invalid verification link.");
      return;
    }

    axios
      .get(`http://localhost:5000/api/auth/verify-email?token=${token}`)
      .then(() => {
        setStatus("✅ Email verified successfully! Redirecting to sign in...");
        setTimeout(() => navigate("/signin"), 2500);
      })
      .catch((err) => {
        console.error(err);
        setStatus("❌ Invalid or expired verification link.");
      });
  }, [params, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <p className="text-lg text-indigo-700">{status}</p>
    </div>
  );
}
