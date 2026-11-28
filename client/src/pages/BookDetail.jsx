import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";

function BookDetail() {
  const { id } = useParams();
  const [result, setResult] = useState({ key: null, book: null, error: null });

  const loading = result.key !== id;
  const book = loading ? null : result.book;
  const error = loading ? null : result.error;

  useEffect(() => {
    let ignore = false;

    axios
      .get(`${import.meta.env.VITE_API_URL}/books/${id}`)
      .then((res) => {
        if (!ignore) {
          setResult({ key: id, book: res.data, error: null });
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err);
          setResult({
            key: id,
            book: null,
            error:
              err.response?.status === 404
                ? "Book not found."
                : "Could not load this book.",
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  const availableCopies = book?.availableCopies ?? 0;
  const totalCopies = book?.totalCopies ?? 0;

  return (
    <main className="mx-auto max-w-3xl p-4">
      <Link to="/" className="text-blue-600 hover:underline">
        ← Back to catalog
      </Link>

      {loading && <p className="mt-4">Loading book...</p>}
      {error && <p className="mt-4 text-red-600">{error}</p>}

      {book && (
        <article className="mt-4 space-y-2">
          <h1 className="text-3xl font-bold">{book.title}</h1>
          <p className="text-gray-700">Author: {book.author}</p>
          <p className="text-gray-700">Genre: {book.genre?.name}</p>
          <p className="text-gray-700">ISBN: {book.isbn}</p>
          <p
            className={
              availableCopies > 0
                ? "font-medium text-green-700"
                : "font-medium text-red-600"
            }
          >
            {availableCopies} of {totalCopies} copies available
          </p>
        </article>
      )}
    </main>
  );
}

export default BookDetail;