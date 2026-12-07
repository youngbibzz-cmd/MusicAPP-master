import { createContext, useContext, useEffect, useState, type ReactNode } from "react"; // React tools
import type { Song } from "./types"; // song shape

const BASE: string = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8081" : ""); // CHANGED: backend address

const resolveUrl = (url: string): string => (url.startsWith("http") ? url : `${BASE}${url}`); // CHANGED: "/uploads/x.mp3" becomes a full backend link

interface PlayerValue { // everything the player shares with the app
  current: Song | null; // song currently loaded
  playing: boolean; // true while audio is playing
  time: number; // seconds played so far
  length: number; // total seconds of the song
  playSong: (song: Song, list: Song[]) => void; // play a song, using list as the queue
  updateSongArtwork: (songId: string, coverImage: string) => void;
  toggle: () => void; // pause or resume
  next: () => void; // skip forward
  prev: () => void; // skip back
  seek: (seconds: number) => void; // jump to a time
}

const PlayerContext = createContext<PlayerValue | null>(null); // the shared container

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [audio] = useState(() => new Audio()); // one audio element for the whole app
  const [queue, setQueue] = useState<Song[]>([]); // songs that will play in order
  const [index, setIndex] = useState(-1); // position in the queue (-1 = nothing)
  const [playing, setPlaying] = useState(false); // is audio playing?
  const [time, setTime] = useState(0); // current position in seconds
  const [length, setLength] = useState(0); // total length in seconds
  const current: Song | null = queue[index] ?? null; // the song at the current position
  const url = current?.audioUrl; // its audio link

  useEffect(() => { // runs whenever the song's audio link changes
    if (!url) return; // nothing to play
    // This is an imperative media element, not React state.
    // eslint-disable-next-line react-hooks/immutability
    audio.src = resolveUrl(url); // CHANGED: always use a full link
    audio.play().catch((err: DOMException) => { // CHANGED: start it and handle failures
      if (err.name === "AbortError") return; // CHANGED: ignore "interrupted by another song"
      console.error("Could not play:", audio.src, err); // CHANGED: show the real reason in the console
      setPlaying(false); // make sure the button shows "play"
    });
  }, [audio, url]);

  useEffect(() => { // wires the audio element to our state
    const onTime = () => setTime(audio.currentTime); // update the progress bar
    const onMeta = () => setLength(Number.isFinite(audio.duration) ? audio.duration : 0); // song length is known
    const onPlay = () => setPlaying(true); // audio started
    const onPause = () => setPlaying(false); // audio paused or ended
    const onEnd = () => setIndex((i) => (i + 1 < queue.length ? i + 1 : i)); // go to the next song if there is one
    const onError = () => console.error("Audio failed to load:", audio.src); // CHANGED: log broken links
    audio.addEventListener("timeupdate", onTime); // listen: time changed
    audio.addEventListener("loadedmetadata", onMeta); // listen: length known
    audio.addEventListener("play", onPlay); // listen: started
    audio.addEventListener("pause", onPause); // listen: paused
    audio.addEventListener("ended", onEnd); // listen: finished
    audio.addEventListener("error", onError); // CHANGED: listen: failed to load
    return () => { // cleanup when something changes
      audio.removeEventListener("timeupdate", onTime); // stop listening
      audio.removeEventListener("loadedmetadata", onMeta); // stop listening
      audio.removeEventListener("play", onPlay); // stop listening
      audio.removeEventListener("pause", onPause); // stop listening
      audio.removeEventListener("ended", onEnd); // stop listening
      audio.removeEventListener("error", onError); // CHANGED: stop listening
    };
  }, [audio, queue.length]);

  const toggle = () => { // pause or resume
    if (!current) return; // nothing loaded
    if (audio.paused) audio.play().catch(() => setPlaying(false)); // resume
    else audio.pause(); // pause
  };

  const playSong = (song: Song, list: Song[]) => { // play a song from a list
    if (current?._id === song._id) { toggle(); return; } // same song: just pause/resume
    const playable = list.filter((s) => s.audioUrl); // skip songs without audio
    setQueue(playable); // remember the list as the queue
    setIndex(playable.findIndex((s) => s._id === song._id)); // jump to the chosen song
  };

  const next = () => setIndex((i) => Math.min(i + 1, queue.length - 1)); // next song (stop at the end)

  const prev = () => { // previous song
    if (audio.currentTime > 3) {
      // eslint-disable-next-line react-hooks/immutability
      audio.currentTime = 0;
      return;
    } // after 3s, restart this song
    setIndex((i) => Math.max(i - 1, 0)); // otherwise go back one
  };

  const seek = (seconds: number) => { // jump to a time
    // eslint-disable-next-line react-hooks/immutability
    audio.currentTime = seconds; // move the audio
    setTime(seconds); // update the bar immediately
  };

  const updateSongArtwork = (songId: string, coverImage: string) => {
    setQueue((songs) => songs.map((song) => song._id === songId ? { ...song, coverImage } : song));
  };

  return ( // share everything with the app
    <PlayerContext.Provider value={{ current, playing, time, length, playSong, updateSongArtwork, toggle, next, prev, seek }}>
      {children}
    </PlayerContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePlayer(): PlayerValue { // shortcut hook used by components
  const ctx = useContext(PlayerContext); // read the container
  if (!ctx) throw new Error("usePlayer must be used inside <PlayerProvider>"); // catch setup mistakes
  return ctx; // hand it back
}