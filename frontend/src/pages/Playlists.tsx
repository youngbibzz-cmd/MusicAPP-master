import { useEffect, useState, type FormEvent } from "react"; // React tools
import { api } from "../api"; // backend calls
import { usePlayer } from "../PlayerContext"; // audio controls
import type { Playlist, PlaylistDetail } from "../types"; // data shapes
import { coverStyle, errMsg, formatTime } from "../utils"; // helpers
import ArtworkImage from "../components/ArtworkImage";

export default function Playlists() {
  const { playSong } = usePlayer(); // play a song
  const [lists, setLists] = useState<Playlist[]>([]); // all my playlists
  const [selected, setSelected] = useState<string | null>(null); // id of the open playlist
  const [detailResult, setDetailResult] = useState<{ id: string; data: PlaylistDetail } | null>(null);
  const detail = selected && detailResult?.id === selected ? detailResult.data : null;
  const [name, setName] = useState(""); // name for a new playlist
  const [error, setError] = useState(""); // error message

  useEffect(() => { // load my playlists once
    api.getPlaylists().then(setLists).catch((e) => setError(errMsg(e))); // fetch them
  }, []);

  useEffect(() => { // load the open playlist's songs
    if (!selected) return; // nothing selected
    let ignore = false;
    api.getPlaylist(selected)
      .then((data) => { if (!ignore) setDetailResult({ id: selected, data }); }) // fetch it
      .catch((e) => { if (!ignore) setError(errMsg(e)); });
    return () => { ignore = true; };
  }, [selected]);

  const create = async (e: FormEvent) => { // create a playlist
    e.preventDefault(); // stop the page from reloading
    if (!name.trim()) return; // ignore empty names
    try { // try it
      const p = await api.createPlaylist({ name }); // call the backend
      setLists([p, ...lists]); // add it to the top of the list
      setName(""); // clear the box
      setSelected(p._id); // open it
    } catch (err) { // it failed
      setError(errMsg(err)); // show why
    }
  };

  const removePlaylist = async () => { // delete the open playlist
    if (!detail || !window.confirm(`Delete "${detail.name}"?`)) return; // ask first
    try { // try it
      await api.deletePlaylist(detail._id); // call the backend
      setLists(lists.filter((l) => l._id !== detail._id)); // remove it from the list
      setSelected(null); // close it
    } catch (err) { // it failed
      setError(errMsg(err)); // show why
    }
  };

  const removeSong = async (songId: string) => { // remove a song from the open playlist
    if (!detail) return; // nothing open
    try { // try it
      await api.removeSong(detail._id, songId); // call the backend
      setDetailResult({ id: detail._id, data: { ...detail, songs: detail.songs.filter((s) => s._id !== songId) } }); // update the screen
    } catch (err) { // it failed
      setError(errMsg(err)); // show why
    }
  };

  return ( // two columns: list on the left, songs on the right
    <div className="split">
      {/* left: my playlists */}
      <aside className="panel">
        {/* heading */}
        <h2>Your playlists</h2>
        {/* new playlist form */}
        <form className="row" onSubmit={create}>
          {/* name box */}
          <input className="input grow" placeholder="New playlist name" value={name} onChange={(e) => setName(e.target.value)} />
          {/* create button */}
          <button className="btn">Add</button>
        </form>
        {/* message when there are none */}
        {lists.length === 0 && <p className="muted">No playlists yet.</p>}
        {/* one button per playlist */}
        {lists.map((l) => (
          <button key={l._id} className={`list-btn ${selected === l._id ? "active" : ""}`} onClick={() => setSelected(l._id)}>
            {/* name and song count */}
            {l.name} <span className="muted">· {l.songs.length} songs</span>
          </button>
        ))}
      </aside>
      {/* right: the open playlist */}
      <section className="panel">
        {/* error message */}
        {error && <p className="error">{error}</p>}
        {/* nothing open yet */}
        {!detail && <p className="muted">Pick a playlist to see its songs.</p>}
        {/* the open playlist */}
        {detail && (
          <>
            {/* heading with a delete button */}
            <div className="row">
              {/* playlist name */}
              <h2 className="grow">{detail.name}</h2>
              {/* delete the playlist */}
              <button className="btn danger" onClick={removePlaylist}>Delete playlist</button>
            </div>
            {/* empty playlist */}
            {detail.songs.length === 0 && <p className="muted">Empty. Use "Add to playlist" on a song in Discover.</p>}
            {/* one row per song */}
            {detail.songs.map((s) => (
              <div key={s._id} className="row song-row">
                {/* small cover */}
                <div className="mini-cover" style={coverStyle(s.title)}>
                  <ArtworkImage key={`${s._id}-${s.coverImage}`} src={s.coverImage} title={s.title} />
                </div>
                {/* title and artist */}
                <div className="grow"><strong>{s.title}</strong><br /><span className="muted">{s.artist} {s.duration ? `· ${formatTime(s.duration)}` : ""}</span></div>
                {/* play this song, with the playlist as the queue */}
                <button className="icon-btn" disabled={!s.audioUrl} onClick={() => playSong(s, detail.songs)} aria-label="Play">▶</button>
                {/* remove from the playlist */}
                <button className="icon-btn" onClick={() => removeSong(s._id)} aria-label="Remove">✕</button>
              </div>
            ))}
          </>
        )}
      </section>
    </div>
  );
}