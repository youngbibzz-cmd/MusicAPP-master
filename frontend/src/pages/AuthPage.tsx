import { useState, type ChangeEvent, type FormEvent } from "react"; // React tools
import { Link, useNavigate } from "react-router-dom"; // navigation
import { useAuth } from "../AuthContext"; // login functions
import type { Role } from "../types"; // role type
import { errMsg } from "../utils"; // error helper

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth(); // auth actions
  const navigate = useNavigate(); // change pages from code
  const [form, setForm] = useState({ username: "", email: "", password: "", role: "user" }); // form values
  const [error, setError] = useState(""); // error message
  const [busy, setBusy] = useState(false); // is the request running?
  const isLogin = mode === "login"; // which form are we showing?

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value }); // update one field as the user types

  const submit = async (e: FormEvent) => { // runs when the form is submitted
    e.preventDefault(); // stop the page from reloading
    setError(""); // clear old errors
    setBusy(true); // disable the button
    try { // try it
      if (isLogin) await login(form.email, form.password); // log in
      else await register(form.username, form.email, form.password, form.role as Role); // or sign up
      navigate("/"); // go to the home page
    } catch (err) { // it failed
      setError(errMsg(err)); // show why
    } finally { // always
      setBusy(false); // re-enable the button
    }
  };

  return ( // the form card
    <form className="form-card" onSubmit={submit}>
      {/* heading */}
      <h2>{isLogin ? "Welcome back" : "Create your account"}</h2>
      {/* username only when signing up */}
      {!isLogin && <input className="input" placeholder="Username" value={form.username} onChange={set("username")} required minLength={3} />}
      {/* email */}
      <input className="input" type="email" placeholder="Email" value={form.email} onChange={set("email")} required />
      {/* password */}
      <input className="input" type="password" placeholder="Password (min 6 characters)" value={form.password} onChange={set("password")} required minLength={6} />
      {/* role choice only when signing up */}
      {!isLogin && (
        <select className="input" value={form.role} onChange={set("role")}>
          {/* normal listener */}
          <option value="user">Listener</option>
          {/* can upload music */}
          <option value="musician">Musician (can upload music)</option>
        </select>
      )}
      {/* error message */}
      {error && <p className="error">{error}</p>}
      {/* submit button */}
      <button className="btn" disabled={busy}>{busy ? "Please wait…" : isLogin ? "Log in" : "Sign up"}</button>
      {/* link to the other form */}
      <p className="muted">{isLogin ? "New here? " : "Already have an account? "}<Link to={isLogin ? "/register" : "/login"} className="grad-text">{isLogin ? "Sign up" : "Log in"}</Link></p>
    </form>
  );
}