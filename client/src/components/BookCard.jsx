import { Link } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext.jsx";

function BookCard({ book }) {
  const { readingList, dispatch } = useReadingList();
  const available = book.availableCopies > 0;
  const inList = readingList.some((b) => b.id === book.id);

  function handleClick(e) {
    e.preventDefault();
    if (inList) {
      dispatch({ type: "REMOVE_BOOK", payload: book.id });
    } else {
      dispatch({ type: "ADD_BOOK", payload: book });
    }
  }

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
      <button
        type="button"
        onClick={handleClick}
        aria-label={
          inList
            ? `Remove ${book.title} from reading list`
            : `Add ${book.title} to reading list`
        }
        className={`mt-3 rounded px-3 py-1.5 text-xs font-medium transition ${
          inList
            ? "bg-red-50 text-red-700 hover:bg-red-100"
            : "bg-blue-600 text-white hover:bg-blue-700"
        }`}
      >
        {inList ? "Remove" : "Add to reading list"}
      </button>
    </Link>
  );
}

export default BookCard;
