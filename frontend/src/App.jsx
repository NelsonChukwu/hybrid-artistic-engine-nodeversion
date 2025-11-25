import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import About from "./pages/About";
import SketchImagePro from "./pages/SketchImagePro";
import ArtistProfile from "./pages/ArtistProfile";
import Gallery from "./pages/Gallery";
import VerifyEmail from "./pages/VerifyEmail";
import VerifySuccess from "./pages/VerifySuccess";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Dashboard from "./pages/Dashboard";
import "./index.css";

export default function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        {/* 🌐 Public Pages */}
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/artist-profile" element={<ArtistProfile />} />
        <Route path="/sketch-image-pro" element={<SketchImagePro />} />

        {/* 🔐 Authentication */}
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* 🎨 Protected User Area */}
        <Route path="/dashboard" element={<Dashboard />} />

        <Route path="/verify-email" element={<VerifyEmail />} />
    <Route path="/verify-success" element={<VerifySuccess />} />

      </Routes>
    </Router>
  );
}
