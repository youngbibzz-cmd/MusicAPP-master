 import { useEffect, useState } from "react"; // React tools
import { api } from "../api"; // backend calls
import { useAuth } from "../AuthContext"; // who is logged in
import type { Role, User } from "../types"; // data shapes
import { errMsg } from "../utils"; // error helper

export default function Admin() {
  const { user: me } = useAuth(); // the admin viewing this page
  const [users, setUsers] = useState<User[]>([]); // all users
  const [error, setError] = useState(""); // error message
  const [artworkBusy, setArtworkBusy] = useState(false);
  const [artworkResult, setArtworkResult] = useState("");

  useEffect(() => { // load all users once
    api.getUsers().then(setUsers).catch((e) => setError(errMsg(e))); // fetch them
  }, []);

  const changeRole = async (id: string, role: Role) => { // change someone's role
    try { // try it
      const updated = await api.setRole(id, role); // call the backend
      setUsers(users.map((u) => (u._id === id ? updated : u))); // update the table
    } catch (err) { // it failed
      setError(errMsg(err)); // show why
    }
  };

  const remove = async (u: User) => { // delete a user
    if (!window.confirm(`Delete ${u.username} and everything they created?`)) return; // ask first
    try { // try it
      await api.deleteUser(u._id); // call the backend
      setUsers(users.filter((x) => x._id !== u._id)); // remove the row
    } catch (err) { // it failed
      setError(errMsg(err)); // show why
    }
  };

  const fetchArtwork = async () => {
    setArtworkBusy(true);
    setError("");
    setArtworkResult("");
    try {
      const result = await api.fetchMissingArtwork();
      setArtworkResult(`Checked ${result.checked} songs: found ${result.matched} covers, ${result.missing} still missing, ${result.failed} lookup errors.`);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setArtworkBusy(false);
    }
  };

  return ( // the users table
    <section className="panel">
      <h2>Song artwork</h2>
      <p className="muted">Find original album artwork for existing songs without a cover. Existing artwork is preserved.</p>
      <button className="btn" onClick={fetchArtwork} disabled={artworkBusy}>
        {artworkBusy ? "Looking up artwork…" : "Fetch missing artwork"}
      </button>
      {artworkResult && <p className="muted">{artworkResult}</p>}
      {/* heading */}
      <h2>Manage users</h2>
      {/* error message */}
      {error && <p className="error">{error}</p>}
      {/* scrolls sideways on small screens */}
      <div className="table-wrap">
        {/* the table */}
        <table className="table">
          {/* column titles */}
          <thead><tr><th>User</th><th>Email</th><th>Role</th><th /></tr></thead>
          {/* one row per user */}
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                {/* username */}
                <td>{u.username}</td>
                {/* email */}
                <td className="muted">{u.email}</td>
                {/* role menu (disabled for yourself) */}
                <td>
                  <select className="input" value={u.role} disabled={u._id === me?._id} onChange={(e) => changeRole(u._id, e.target.value as Role)}>
                    {/* normal user */}
                    <option value="user">user</option>
                    {/* can upload */}
                    <option value="musician">musician</option>
                    {/* full control */}
                    <option value="admin">admin</option>
                  </select>
                </td>
                {/* delete button (disabled for yourself) */}
                <td><button className="btn danger" disabled={u._id === me?._id} onClick={() => remove(u)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}