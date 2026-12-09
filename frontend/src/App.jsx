import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home.jsx";
import AdminApp from "./admin/AdminApp.jsx";

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin" element={<AdminApp />} />
      </Routes>

      <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-600">
        <p>
          Copyright &copy; {new Date().getFullYear()} Scribbles Montessori Pre School. All Rights Reserved.
        </p>
      </footer>
    </>
  );
}
