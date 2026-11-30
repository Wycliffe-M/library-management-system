import { Link } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const { readingList } = useReadingList();
  const { isAuthenticated, logout } = useAuth();

  return (
    <nav
      aria-label="Main navigation"
      className="border-b border-gray-200 bg-white"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-xl font-bold text-gray-900">
          Library
        </Link>
        <div className="flex items-center gap-4">
          <Link
            to="/book-space"
            className="text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            Book a Space
          </Link>
          <Link
            to="/reading-list"
            className="text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            Reading List ({readingList.length})
          </Link>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={logout}
              className="text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              Logout
            </button>
          ) : (
            <Link
              to="/login"
              className="text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}