import { useState, type ChangeEvent, type FormEvent } from "react"; // React tools
import { useNavigate } from "react-router-dom"; // navigation
import { api } from "../api"; // backend calls
import { useAuth } from "../AuthContext"; // who is logged in
import { uploadAudio } from "../cloudinary"; // Cloudinary upload
import { errMsg } from "../utils"; // error helper

export default function Upload() {
  const { user } = useAuth(); // login state
  const navigate = useNavigate(); // change pages from code
  const [form, setForm] = useState({ title: "", artist: user?.username ?? "", album: "", genre: "", releaseYear: "", coverImage: "" }); // form values
  const [file, setFile] = useState<File | null>(null); // the chosen audio file
  const [progress, setProgress] = useState(0); // upload percent
  const [busy, setBusy] = useState(false); // is the upload running?
  const [error, setError] = useState(""); // error message

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value }); // update one field as the user types

  const submit = async (e: FormEvent) => { // runs when the form is submitted
    e.preventDefault(); // stop the page from reloading
    setError(""); // clear old errors
    if (!file) { setError("Please choose an audio file"); return; } // a file is required
    setBusy(true); // disable the button
    try { // try it
      const { url, duration } = await uploadAudio(file, setProgress); // 1) upload the audio to Cloudinary
      await api.createSong({ // 2) save the song in our backend
        title: form.title, // song name
        artist: form.artist, // artist name
        album: form.album || undefined, // skip if empty
        genre: form.genre || undefined, // skip if empty
        releaseYear: form.releaseYear ? Number(form.releaseYear) : undefined, // text to number
        duration, // length from Cloudinary
        audioUrl: url, // the Cloudinary link
        coverImage: form.coverImage.trim() || undefined, // optional manual artwork override
      });
      navigate("/"); // go see the new song
    } catch (err) { // something failed
      setError(errMsg(err)); // show why
    } finally { // always
      setBusy(false); // re-enable the button
    }
  };

  return ( // the upload form
    <form className="form-card" onSubmit={submit}>
      {/* heading */}
      <h2>Upload a song</h2>
      {/* title */}
      <input className="input" placeholder="Title" value={form.title} onChange={set("title")} required />
      {/* artist */}
      <input className="input" placeholder="Artist" value={form.artist} onChange={set("artist")} required />
      {/* album */}
      <input className="input" placeholder="Album (optional)" value={form.album} onChange={set("album")} />
      {/* genre */}
      <input className="input" placeholder="Genre (optional)" value={form.genre} onChange={set("genre")} />
      {/* year */}
      <input className="input" type="number" placeholder="Release year (optional)" value={form.releaseYear} onChange={set("releaseYear")} />
      {/* optional manual cover image override */}
      <input className="input" type="url" placeholder="Artwork image URL (optional; found automatically if empty)" value={form.coverImage} onChange={set("coverImage")} />
      {/* audio file picker */}
      <input className="input" type="file" accept="audio/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
      {/* progress bar while uploading */}
      {busy && <div className="bar"><span style={{ width: `${progress}%` }} /></div>}
      {/* error message */}
      {error && <p className="error">{error}</p>}
      {/* submit button */}
      <button className="btn" disabled={busy}>{busy ? `Uploading… ${progress}%` : "Upload"}</button>
    </form>
  );
}