import { Link } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext.jsx";

export default function Navbar() {
  const { readingList } = useReadingList();

  return (
    <nav
      aria-label="Main navigation"
      className="border-b border-gray-200 bg-white"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-xl font-bold text-gray-900">
          Library
        </Link>
        <Link
          to="/reading-list"
          className="text-sm font-medium text-gray-700 hover:text-gray-900"
        >
          Reading List ({readingList.length})
        </Link>
      </div>
    </nav>
  );
}