import { NavLink, useNavigate } from "react-router-dom"; // links that know which page is active
import { useAuth } from "../AuthContext"; // who is logged in

const cls = ({ isActive }: { isActive: boolean }) => (isActive ? "link active" : "link"); // highlight the current page

export default function Navbar() {
  const { user, logout } = useAuth(); // login state
  const navigate = useNavigate(); // lets us change pages from code
  const isCreator = user?.role === "musician" || user?.role === "admin"; // can this user upload?

  return ( // the top bar
    <header className="nav">
      {/* logo */}
      <NavLink to="/" className="brand">♪ Wavelength</NavLink>
      {/* main links */}
      <nav className="nav-links">
        {/* everyone sees Discover */}
        <NavLink to="/" end className={cls}>Discover</NavLink>
        {/* only logged-in users see Playlists */}
        {user && <NavLink to="/playlists" className={cls}>Playlists</NavLink>}
        {/* only musicians and admins see Upload */}
        {isCreator && <NavLink to="/upload" className={cls}>Upload</NavLink>}
        {/* only admins see Admin */}
        {user?.role === "admin" && <NavLink to="/admin" className={cls}>Admin</NavLink>}
      </nav>
      {/* pushes the next items to the right */}
      <div className="spacer" />
      {/* logged in or not? */}
      {user ? (
        <>
          {/* link to my account, with a coloured role badge */}
          <NavLink to="/account" className={cls}>{user.username} <span className={`badge ${user.role}`}>{user.role}</span></NavLink>
          {/* log out, then go home */}
          <button className="btn ghost" onClick={() => { logout(); navigate("/"); }}>Log out</button>
        </>
      ) : (
        <>
          {/* link to the login page */}
          <NavLink to="/login" className={cls}>Log in</NavLink>
          {/* link to the sign-up page */}
          <NavLink to="/register" className="btn">Sign up</NavLink>
        </>
      )}
    </header>
  );
}