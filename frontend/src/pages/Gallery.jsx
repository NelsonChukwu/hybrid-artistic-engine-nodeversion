export default function Gallery() {
  const artworks = [
    { id: 1, src: "https://via.placeholder.com/300x200", title: "Lighthouse Sketch" },
    { id: 2, src: "https://via.placeholder.com/300x200", title: "Mountain Glow" },
    { id: 3, src: "https://via.placeholder.com/300x200", title: "City Skyline" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 px-6 pt-24">
      <h2 className="text-4xl font-bold text-center text-indigo-600 mb-8">Gallery</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {artworks.map((art) => (
          <div key={art.id} className="bg-white rounded-lg shadow hover:shadow-lg transition">
            <img src={art.src} alt={art.title} className="w-full rounded-t-lg" />
            <div className="p-4">
              <h3 className="text-lg font-semibold text-indigo-700">{art.title}</h3>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
