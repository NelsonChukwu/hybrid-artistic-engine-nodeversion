export default function ArtistProfile() {
  return (
    <div className="min-h-screen bg-white flex flex-col justify-center items-center px-6 pt-20">
      <h2 className="text-4xl font-bold text-indigo-600 mb-6">Artist Profile</h2>
      <div className="max-w-lg text-center">
        <img
          src="https://via.placeholder.com/150"
          alt="Artist"
          className="w-40 h-40 rounded-full mx-auto mb-4 shadow-lg"
        />
        <h3 className="text-2xl font-semibold">John Doe</h3>
        <p className="text-gray-500 mb-6">Digital Artist & Sketch Creator</p>
        <p className="text-gray-700 mb-4">
          “Art meets innovation — combining human creativity with the intelligence of AI.”
        </p>
        <a
          href="#"
          className="text-indigo-600 hover:text-indigo-800 font-medium underline"
        >
          Go to Gallery for More Arts →
        </a>
      </div>
    </div>
  );
}
