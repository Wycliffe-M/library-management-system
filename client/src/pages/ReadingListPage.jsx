import { Link } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext.jsx";

export default function ReadingListPage() {
  const { readingList, dispatch } = useReadingList();

  function handleClear() {
    if (window.confirm("Remove all books from your reading list?")) {
      dispatch({ type: "CLEAR_LIST" });
    }
  }

  return (
    <div className="mx-auto max-w-6xl p-4">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">My Reading List</h1>
        {readingList.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="rounded border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-50"
          >
            Clear list
          </button>
        )}
      </div>

      {readingList.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
          <p className="text-gray-600">Your reading list is currently empty.</p>
          <Link
            to="/"
            className="mt-4 inline-block rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Browse catalog
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
          {readingList.map((book) => (
            <li
              key={book.id}
              className="flex items-center justify-between gap-4 p-4"
            >
              <div>
                <Link
                  to={`/books/${book.id}`}
                  className="text-base font-semibold text-gray-900 hover:text-blue-600 hover:underline"
                >
                  {book.title}
                </Link>
                <p className="text-sm text-gray-600">by {book.author}</p>
                {book.genre?.name && (
                  <span className="mt-1 inline-block rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                    {book.genre.name}
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-label={`Remove ${book.title}`}
                onClick={() =>
                  dispatch({ type: "REMOVE_BOOK", payload: book.id })
                }
                className="rounded bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-100"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}