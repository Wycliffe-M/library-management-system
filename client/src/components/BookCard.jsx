import { Link } from "react-router-dom";

function BookCard({ book }) {
  const available = book.availableCopies > 0;

  return (
    <Link
      to={`/books/${book.id}`}
      className="block rounded-lg border border-gray-200 p-4 shadow-sm transition hover:shadow-md"
    >
      <h2 className="text-lg font-semibold">{book.title}</h2>
      <p className="text-sm text-gray-600">by {book.author}</p>
      <p className="mt-2 inline-block rounded bg-gray-100 px-2 py-1 text-xs text-gray-700">
        {book.genre.name}
      </p>
      <p
        className={`mt-2 text-sm ${available ? "text-green-700" : "text-red-600"}`}
      >
        {available
          ? `${book.availableCopies} of ${book.totalCopies} copies available`
          : "Unavailable"}
      </p>
    </Link>
  );
}

export default BookCard;