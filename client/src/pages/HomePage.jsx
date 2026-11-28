import { useEffect, useState } from "react";
import axios from "axios";
import SearchBar from "../components/SearchBar.jsx";
import BookGrid from "../components/BookGrid.jsx";

function HomePage() {
  const [search, setSearch] = useState("");
  const [genreId, setGenreId] = useState("");
  const [sort, setSort] = useState("");
  const [genres, setGenres] = useState([]);

  useEffect(() => {
    axios
      .get(`${import.meta.env.VITE_API_URL}/genres`)
      .then((res) => {
        const sortedGenres = [...res.data].sort((a, b) =>
          a.name.localeCompare(b.name)
        );
        setGenres(sortedGenres);
      })
      .catch((err) => console.error(err));
  }, []);

  return (
    <main className="mx-auto max-w-6xl p-4">
      <h1 className="mb-4 text-3xl font-bold">Library Catalog</h1>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <SearchBar onSearch={setSearch} />
        <select
          value={genreId}
          onChange={(e) => setGenreId(e.target.value)}
          className="rounded-lg border border-gray-300 px-4 py-2"
        >
          <option value="">All genres</option>
          {genres.map((genre) => (
            <option key={genre.id} value={genre.id}>
              {genre.name}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort books"
          className="rounded-lg border border-gray-300 px-4 py-2"
        >
          <option value="">Default order</option>
          <option value="title">Sort by title (A-Z)</option>
          <option value="author">Sort by author (A-Z)</option>
        </select>
      </div>

      <BookGrid search={search} genreId={genreId} sort={sort} />
    </main>
  );
}

export default HomePage;