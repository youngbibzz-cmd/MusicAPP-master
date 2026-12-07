import { useState, type FormEvent } from "react"; // React tools
import { useNavigate } from "react-router-dom"; // navigation
import { api } from "../api"; // backend calls
import { useAuth } from "../AuthContext"; // login state
import { errMsg } from "../utils"; // error helper

export default function Account() {
  const { user, applyUser, logout } = useAuth(); // login state and actions
  const navigate = useNavigate(); // change pages from code
  const [username, setUsername] = useState(user?.username ?? ""); // username box
  const [email, setEmail] = useState(user?.email ?? ""); // email box
  const [currentPassword, setCurrentPassword] = useState(""); // old password (needed to change it)
  const [newPassword, setNewPassword] = useState(""); // new password
  const [delPassword, setDelPassword] = useState(""); // password to confirm deleting
  const [msg, setMsg] = useState(""); // success message
  const [error, setError] = useState(""); // error message

  const save = async (e: FormEvent) => { // save my changes
    e.preventDefault(); // stop the page from reloading
    setError(""); // clear old messages
    setMsg(""); // clear old messages
    try { // try it
      const updated = await api.updateMe({ // call the backend
        username, // new username
        email, // new email
        ...(newPassword ? { password: newPassword, currentPassword } : {}), // only send passwords if changing it
      });
      applyUser(updated); // store the updated user and new token
      setNewPassword(""); // clear the box
      setCurrentPassword(""); // clear the box
      setMsg("Saved ✓"); // success message
    } catch (err) { // it failed
      setError(errMsg(err)); // show why
    }
  };

  const remove = async (e: FormEvent) => { // delete my account
    e.preventDefault(); // stop the page from reloading
    if (!window.confirm("This permanently deletes your account and everything you created. Continue?")) return; // ask first
    try { // try it
      await api.deleteMe(delPassword); // call the backend
      logout(); // forget the login
      navigate("/"); // go home
    } catch (err) { // it failed
      setError(errMsg(err)); // show why
    }
  };

  return ( // two cards: edit and delete
    <div className="stack">
      {/* edit form */}
      <form className="form-card" onSubmit={save}>
        {/* heading */}
        <h2>My account <span className={`badge ${user?.role}`}>{user?.role}</span></h2>
        {/* username */}
        <input className="input" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        {/* email */}
        <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {/* new password (optional) */}
        <input className="input" type="password" placeholder="New password (optional)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={6} />
        {/* old password, only needed when setting a new one */}
        {newPassword && <input className="input" type="password" placeholder="Current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />}
        {/* success message */}
        {msg && <p className="ok">{msg}</p>}
        {/* error message */}
        {error && <p className="error">{error}</p>}
        {/* save button */}
        <button className="btn">Save changes</button>
      </form>
      {/* danger zone */}
      <form className="form-card danger-zone" onSubmit={remove}>
        {/* heading */}
        <h2>Delete account</h2>
        {/* warning */}
        <p className="muted">This removes your account, songs, artists and playlists forever.</p>
        {/* password confirmation */}
        <input className="input" type="password" placeholder="Enter your password to confirm" value={delPassword} onChange={(e) => setDelPassword(e.target.value)} required />
        {/* delete button */}
        <button className="btn danger">Delete my account</button>
      </form>
    </div>
  );
}