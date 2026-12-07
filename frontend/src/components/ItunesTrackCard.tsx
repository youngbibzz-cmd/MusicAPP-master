import { useState } from "react";
import type { ItunesTrack } from "../types";
import { formatTime } from "../utils";

const BADGE_URL = "https://tools.applemediaservices.com/api/badges/listen-on-apple-music/black/en-us?size=250x83";

export default function ItunesTrackCard({ track }: { track: ItunesTrack }) {
  const [badgeFailed, setBadgeFailed] = useState(false);
  const year = track.releaseDate ? new Date(track.releaseDate).getFullYear() : null;
  const duration = track.durationMs ? formatTime(Math.floor(track.durationMs / 1000)) : "";

  return (
    <article className="card itunes-card">
      <div className="cover" style={{ background: "linear-gradient(135deg, #ed5a75, #9657e8)" }}>
        {track.artworkUrl && <img className="itunes-artwork" src={track.artworkUrl} alt={`${track.album || track.title} album artwork`} loading="lazy" />}
      </div>
      <h3>{track.title}</h3>
      <p className="muted">{track.artist}</p>
      {track.album && <p className="muted itunes-album">{track.album}</p>}
      <div className="meta">
        {track.genre && <span className="pill">{track.genre}</span>}
        {duration && <span className="muted">{duration}</span>}
        {year && Number.isFinite(year) && <span className="muted">{year}</span>}
      </div>
      <a className="itunes-store-link" href={track.storeUrl} target="_blank" rel="noreferrer" aria-label={`View ${track.title} by ${track.artist} on Apple Music`}>
        {!badgeFailed && <img src={BADGE_URL} alt="Listen on Apple Music" onError={() => setBadgeFailed(true)} />}
        {badgeFailed && <span>Listen on Apple Music ↗</span>}
      </a>
      {track.previewUrl && (
        <div className="itunes-preview">
          <audio
            controls
            controlsList="nodownload"
            preload="none"
            src={track.previewUrl}
            aria-label={`Preview ${track.title} by ${track.artist}`}
            data-itunes-preview
            onPlay={(event) => {
              document.querySelectorAll<HTMLAudioElement>("audio[data-itunes-preview]").forEach((audio) => {
                if (audio !== event.currentTarget) audio.pause();
              });
            }}
          />
          <small>Preview provided courtesy of iTunes.</small>
        </div>
      )}
    </article>
  );
}
