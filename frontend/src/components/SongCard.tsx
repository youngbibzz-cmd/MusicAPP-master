import { useState } from "react";
import { useAuth } from "../AuthContext"; // who is logged in
import { usePlayer } from "../PlayerContext"; // audio controls
import type { Playlist, Song } from "../types"; // data shapes
import { coverStyle, formatTime } from "../utils"; // helpers
import ArtworkImage from "./ArtworkImage";

interface Props { // what the parent gives this card
  song: Song; // the song to show
  list: Song[]; // the full list it belongs to (becomes the play queue)
  playlists: Playlist[]; // my playlists (for the "add" menu)
  onAdd: (playlistId: string, songId: string) => void; // add to a playlist
  onDelete: (song: Song) => void; // delete this song
  onUpdateCover: (song: Song, coverImage: string) => Promise<boolean>;
}

export default function SongCard({ song, list, playlists, onAdd, onDelete, onUpdateCover }: Props) {
  const { user } = useAuth(); // login state
  const { current, playing, playSong } = usePlayer(); // player state
  const [editingCover, setEditingCover] = useState(false);
  const [coverInput, setCoverInput] = useState(song.coverImage ?? "");
  const isCurrent = current?._id === song._id; // is this the loaded song?
  const canDelete = !!user && (user.role === "admin" || song.uploadedBy?._id === user._id); // admin or owner

  return ( // one song tile
    <article className="card">
      {/* gradient cover art with a play button on top */}
      <div className="cover" style={coverStyle(song.title)}>
        <ArtworkImage key={song.coverImage} src={song.coverImage} title={song.title} />
        {/* disabled when the song has no audio */}
        <button className="play" onClick={() => playSong(song, list)} disabled={!song.audioUrl} aria-label={`Play ${song.title}`}>
          {/* show pause while this song is playing */}
          {isCurrent && playing ? "❚❚" : "▶"}
        </button>
      </div>
      {/* song title */}
      <h3>{song.title}</h3>
      {/* artist and uploader */}
      <p className="muted">{song.artist}{song.uploadedBy ? ` · by ${song.uploadedBy.username}` : ""}</p>
      {/* genre pill and length */}
      <div className="meta">
        {/* only show the genre if there is one */}
        {song.genre && <span className="pill">{song.genre}</span>}
        {/* only show the length if known */}
        {song.duration ? <span className="muted">{formatTime(song.duration)}</span> : null}
      </div>
      {/* "add to playlist" menu for logged-in users who have playlists */}
      {user && playlists.length > 0 && (
        <select className="input" value="" onChange={(e) => { if (e.target.value) onAdd(e.target.value, song._id); }}>
          {/* placeholder option */}
          <option value="">＋ Add to playlist</option>
          {/* one option per playlist */}
          {playlists.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
        </select>
      )}
      {/* delete button for the owner or an admin */}
      {canDelete && <button className="btn danger" onClick={() => onDelete(song)}>Delete</button>}
      {canDelete && (
        <div className="artwork-editor">
          {!editingCover ? (
            <button className="btn ghost" onClick={() => setEditingCover(true)}>Change artwork</button>
          ) : (
            <form onSubmit={async (event) => {
              event.preventDefault();
              if (await onUpdateCover(song, coverInput.trim())) setEditingCover(false);
            }}>
              <input className="input" type="url" placeholder="Artwork image URL" value={coverInput} onChange={(event) => setCoverInput(event.target.value)} required />
              <div className="row">
                <button className="btn" type="submit">Save artwork</button>
                <button className="btn ghost" type="button" onClick={() => setEditingCover(false)}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}
    </article>
  );
}