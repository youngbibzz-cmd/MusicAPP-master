import { Route, Routes } from "react-router-dom"; // page routing
import Navbar from "./components/Navbar"; // top bar
import Player from "./components/Player"; // bottom music player
import ProtectedRoute from "./components/ProtectedRoute"; // login/role guard
import Home from "./pages/Home"; // song browser
import AuthPage from "./pages/AuthPage"; // login and sign-up form
import Upload from "./pages/Upload"; // add a song
import Playlists from "./pages/Playlists"; // my playlists
import Account from "./pages/Account"; // edit/delete my account
import Admin from "./pages/Admin"; // manage users

export default function App() {
  return ( // the layout of every page
    <div className="app">
      {/* top navigation bar, on every page */}
      <Navbar />
      {/* the page content */}
      <main className="page">
        {/* decides which page to show based on the URL */}
        <Routes>
          {/* home: anyone */}
          <Route path="/" element={<Home />} />
          {/* log in: anyone */}
          <Route path="/login" element={<AuthPage mode="login" />} />
          {/* sign up: anyone */}
          <Route path="/register" element={<AuthPage mode="register" />} />
          {/* playlists: any logged-in user */}
          <Route path="/playlists" element={<ProtectedRoute><Playlists /></ProtectedRoute>} />
          {/* upload: musicians and admins only */}
          <Route path="/upload" element={<ProtectedRoute roles={["musician", "admin"]}><Upload /></ProtectedRoute>} />
          {/* account: any logged-in user */}
          <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          {/* admin panel: admins only */}
          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><Admin /></ProtectedRoute>} />
          {/* anything else */}
          <Route path="*" element={<p className="empty">Page not found</p>} />
        </Routes>
      </main>
      {/* bottom music player, on every page */}
      <Player />
    </div>
  );
}