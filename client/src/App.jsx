import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage.jsx";
import BookDetail from "./pages/BookDetail.jsx";
import { ReadingListProvider } from "./context/ReadingListContext.jsx";
import Navbar from "./components/Navbar.jsx";
import ReadingListPage from "./pages/ReadingListPage.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";

function App() {
  return (
    <AuthProvider>
      <ReadingListProvider>
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />
          <Route path="/reading-list" element={<ReadingListPage />} />
        </Routes>
      </ReadingListProvider>
    </AuthProvider>
  );
}

export default App;
