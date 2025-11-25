import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("upload");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [generating, setGenerating] = useState(false);

  // ✅ Fetch user profile
  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      navigate("/signin");
      return;
    }

    axios
      .get("http://localhost:5000/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setUser(res.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Profile fetch failed:", err);
        setError("Session expired. Please sign in again.");
        localStorage.removeItem("authToken");
        setTimeout(() => navigate("/signin"), 2000);
      });
  }, [navigate]);

  // ✅ Logout
  const handleLogout = () => {
    localStorage.removeItem("authToken");
    navigate("/signin");
  };

  // ✅ Handle image upload and preview
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
  };

  // ✅ Generate AI Sketch using backend API
  const handleGenerateSketch = async () => {
    if (!selectedFile) {
      alert("Please upload an image first.");
      return;
    }

    const formData = new FormData();
    formData.append("image", selectedFile);

    try {
      setGenerating(true);
      setAiResult(null);

      const res = await axios.post(
        "http://localhost:5000/api/ai/generate-sketch",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      setAiResult(res.data.sketchUrl);
    } catch (err) {
      console.error("Sketch generation failed:", err);
      alert("Error generating sketch. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  // ✅ Download generated sketch
  const handleDownload = () => {
    if (!aiResult) return;
    const link = document.createElement("a");
    link.href = aiResult;
    link.download = "AI_Sketch.png";
    link.click();
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-lg text-gray-700">Loading your dashboard...</p>
      </div>
    );

  if (error)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-red-500">{error}</p>
      </div>
    );

  return (
    <div className="min-h-screen flex flex-col items-center bg-gray-50">
      {/* 🧭 Header */}
      <header className="w-full bg-[#1e2a5a] text-white flex justify-between items-center px-8 py-4 shadow">
        <h1 className="text-xl font-semibold flex items-center gap-2">
          🎨 Hybrid Artistic Engine
        </h1>
        <button
          onClick={handleLogout}
          className="bg-red-500 hover:bg-red-600 text-white px-5 py-2 rounded-lg transition"
        >
          Logout →
        </button>
      </header>

      {/* 🧭 Tabs */}
      <nav className="flex space-x-8 mt-6 mb-6 text-gray-700 font-medium">
        {["Profile", "Upload & Sketch", "Recent Works"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab.toLowerCase().split(" ")[0])}
            className={`px-4 py-2 rounded-lg transition ${
              activeTab === tab.toLowerCase().split(" ")[0]
                ? "bg-indigo-100 text-indigo-700 font-semibold"
                : "hover:text-indigo-700"
            }`}
          >
            {tab}
          </button>
        ))}
      </nav>

      {/* 🧩 Main Content */}
      <main className="bg-white shadow-lg rounded-2xl w-11/12 md:w-3/4 lg:w-2/3 p-8">
        {/* 👤 Profile */}
        {activeTab === "profile" && (
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-indigo-700 mb-2">
              Welcome, {user?.name}
            </h2>
            <p className="text-gray-700 mb-2">Email: {user?.email}</p>
            <p className="text-gray-600 mb-4">
              Joined on {new Date(user?.createdAt).toLocaleDateString()}
            </p>
            {user?.isVerified ? (
              <span className="text-green-600 font-medium">
                ✅ Verified Artist
              </span>
            ) : (
              <span className="text-yellow-600 font-medium">
                ⚠️ Email not verified
              </span>
            )}
          </div>
        )}

        {/* 📤 Upload & Sketch */}
        {activeTab === "upload" && (
          <div className="flex flex-col items-center text-center">
            <div className="flex space-x-4 mb-6">
              <label className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg cursor-pointer transition">
                Upload Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <button
                onClick={handleGenerateSketch}
                disabled={generating}
                className={`${
                  generating
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                } text-white px-6 py-2 rounded-lg transition`}
              >
                {generating ? "Generating..." : "Generate Sketch 🎨"}
              </button>
            </div>

            <div className="flex flex-col md:flex-row justify-center gap-6">
              {/* Uploaded Image */}
              <div className="bg-gray-100 w-72 h-56 rounded-lg flex items-center justify-center text-gray-500 font-medium">
                {preview ? (
                  <img
                    src={preview}
                    alt="Uploaded"
                    className="w-full h-full object-cover rounded-lg"
                  />
                ) : (
                  "Uploaded Image"
                )}
              </div>

              {/* Generated Sketch */}
              <div className="bg-gray-100 w-72 h-56 rounded-lg flex items-center justify-center text-gray-500 font-medium relative">
                {aiResult ? (
                  <>
                    <img
                      src={aiResult}
                      alt="AI Sketch"
                      className="w-full h-full object-cover rounded-lg"
                    />
                    <button
                      onClick={handleDownload}
                      className="absolute bottom-2 right-2 bg-indigo-600 text-white px-3 py-1 rounded hover:bg-indigo-700 text-sm"
                    >
                      ⬇ Download
                    </button>
                  </>
                ) : (
                  "Generated Sketch"
                )}
              </div>
            </div>
          </div>
        )}

        {/* 🖼️ Recent Works */}
        {activeTab === "recent" && (
          <div>
            <h2 className="text-2xl font-semibold text-indigo-700 mb-4 text-center">
              Recent Works
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-gray-100 rounded-lg p-3 flex flex-col items-center justify-center"
                >
                  <div className="w-full h-40 bg-gray-200 mb-2 flex items-center justify-center text-gray-500">
                    Artwork {i}
                  </div>
                  <p className="text-sm text-gray-600">Sketch #{i}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* 🦶 Footer */}
      <footer className="text-gray-500 text-sm mt-6">
        © 2025 Hybrid Artistic Engine | Built with ❤️ by Creative AI
      </footer>
    </div>
  );
}
