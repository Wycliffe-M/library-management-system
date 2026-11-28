import { useEffect, useState } from "react";
import axios from "axios";
import BookCard from "./BookCard.jsx";
import BookCardSkeleton from "./BookCardSkeleton.jsx";

function BookGrid({ search, genreId, sort }) {
  const [result, setResult] = useState({ key: null, books: [], error: null });

  const requestKey = `${search}|${genreId}`;
  const loading = result.key !== requestKey;

  useEffect(() => {
    let ignore = false;

    axios
      .get(`${import.meta.env.VITE_API_URL}/books`, {
        params: {
          search: search || undefined,
          genreId: genreId || undefined,
          limit: 50,
        },
      })
      .then((res) => {
        if (!ignore) {
          setResult({ key: requestKey, books: res.data.data, error: null });
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err);
          setResult({
            key: requestKey,
            books: [],
            error: "Could not load books. Please try again.",
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, [search, genreId, requestKey]);

  if (loading)
    return (
      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        aria-busy="true"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <BookCardSkeleton key={i} />
        ))}
      </div>
    );
  if (result.error) return <p className="text-red-600">{result.error}</p>;
  if (result.books.length === 0) return <p>No books found.</p>;

  const sortedBooks = sort
    ? [...result.books].sort((a, b) => a[sort].localeCompare(b[sort]))
    : result.books;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sortedBooks.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  );
}

export default BookGrid;