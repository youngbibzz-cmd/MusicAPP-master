import { usePlayer } from "../PlayerContext"; // audio controls
import { coverStyle, formatTime } from "../utils"; // helpers
import ArtworkImage from "./ArtworkImage";

export default function Player() {
  const { current, playing, time, length, toggle, next, prev, seek } = usePlayer(); // player state
  if (!current) return null; // nothing playing: show no player

  return ( // the bar fixed to the bottom of the screen
    <footer className="player">
      {/* small cover art */}
      <div className="mini-cover" style={coverStyle(current.title)}>
        <ArtworkImage key={`${current._id}-${current.coverImage}`} src={current.coverImage} title={current.title} />
      </div>
      {/* title and artist */}
      <div className="player-info">
        {/* song title */}
        <strong>{current.title}</strong>
        {/* artist name */}
        <span className="muted">{current.artist}</span>
      </div>
      {/* previous / play-pause / next */}
      <div className="controls">
        {/* previous song */}
        <button className="icon-btn" onClick={prev} aria-label="Previous">⏮</button>
        {/* big play/pause button */}
        <button className="icon-btn big" onClick={toggle} aria-label="Play or pause">{playing ? "❚❚" : "▶"}</button>
        {/* next song */}
        <button className="icon-btn" onClick={next} aria-label="Next">⏭</button>
      </div>
      {/* draggable progress bar */}
      <input className="range" type="range" min={0} max={length || 1} step={0.1} value={time} onChange={(e) => seek(Number(e.target.value))} aria-label="Seek" />
      {/* 1:12 / 3:35 */}
      <span className="muted time">{formatTime(time)} / {formatTime(length)}</span>
    </footer>
  );
}