import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage.jsx";
import BookDetail from "./pages/BookDetail.jsx";
import { ReadingListProvider } from "./context/ReadingListContext.jsx";

function App() {
  return (
    <ReadingListProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/books/:id" element={<BookDetail />} />
      </Routes>
    </ReadingListProvider>
  );
}

export default App;
