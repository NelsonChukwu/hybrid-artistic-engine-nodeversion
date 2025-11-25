import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <nav className="bg-white shadow-md fixed top-0 left-0 w-full z-50">
      <div className="container mx-auto flex justify-between items-center px-6 py-3">
        <Link
          to="/"
          className="text-2xl font-extrabold text-indigo-600 hover:text-indigo-800 transition"
        >
          Hybrid Artistic Engine
        </Link>

        <div className="space-x-6">
          <Link to="/" className="text-gray-700 hover:text-indigo-600 font-medium">
            Home
          </Link>
          <Link to="/about" className="text-gray-700 hover:text-indigo-600 font-medium">
            About Us
          </Link>
          <Link to="/sketch-image-pro" className="text-gray-700 hover:text-indigo-600 font-medium">
            Sketch Image Pro
          </Link>
          <Link to="/artist-profile" className="text-gray-700 hover:text-indigo-600 font-medium">
            Artist Profile
          </Link>
          <Link to="/gallery" className="text-gray-700 hover:text-indigo-600 font-medium">
            Gallery
          </Link>
        </div>
      </div>
    </nav>
  );
}
