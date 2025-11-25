import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function VerifySuccess() {
  const navigate = useNavigate();
  useEffect(() => {
    setTimeout(() => navigate("/signin"), 2500);
  }, [navigate]);
  return (
    <div className="min-h-screen flex items-center justify-center bg-green-50">
      <p className="text-green-700 text-lg font-semibold">
        ✅ Your email has been verified! Redirecting to Sign In…
      </p>
    </div>
  );
}
