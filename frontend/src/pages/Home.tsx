import { useEffect, useState } from "react"; // React tools
import { api } from "../api"; // backend calls
import { useAuth } from "../AuthContext"; // who is logged in
import { usePlayer } from "../PlayerContext";
import SongCard from "../components/SongCard"; // one song tile
import ItunesTrackCard from "../components/ItunesTrackCard";
import type { ItunesSearchResult, Playlist, Song, SongPage } from "../types"; // data shapes
import { errMsg } from "../utils"; // error helper

export default function Home() {
  const { user } = useAuth(); // login state
  const { updateSongArtwork } = usePlayer();
  const [search, setSearch] = useState(""); // what the user typed in the search box
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogDebounced, setCatalogDebounced] = useState("");
  const [catalogResult, setCatalogResult] = useState<{ key: string; data: ItunesSearchResult | null; error: string } | null>(null);
  const [debounced, setDebounced] = useState(""); // search text after a short pause
  const [genre, setGenre] = useState(""); // genre filter
  const [sort, setSort] = useState("-createdAt"); // sort order
  const [page, setPage] = useState(1); // current page
  const [reload, setReload] = useState(0); // bump this number to refetch
  const [songResult, setSongResult] = useState<{ key: string; data: SongPage | null; error: string } | null>(null);
  const [playlistResult, setPlaylistResult] = useState<{ userId: string; playlists: Playlist[]; error: string } | null>(null);
  const [notice, setNotice] = useState(""); // small pop-up message
  const queryKey = JSON.stringify([debounced, genre, sort, page, reload]);
  const currentResult = songResult?.key === queryKey ? songResult : null;
  const data = currentResult?.data ?? null;
  const error = currentResult?.error ?? "";
  const loading = currentResult === null;
  const playlists = user && playlistResult?.userId === user._id ? playlistResult.playlists : [];
  const playlistError = user && playlistResult?.userId === user._id ? playlistResult.error : "";
  const catalogCurrent = catalogResult?.key === catalogDebounced ? catalogResult : null;
  const catalogData = catalogCurrent?.data ?? null;
  const catalogError = catalogCurrent?.error ?? "";
  const catalogLoading = catalogDebounced.trim().length >= 2 && catalogCurrent === null;

  useEffect(() => { // wait 400ms after typing before searching
    const t = setTimeout(() => { setDebounced(search); setPage(1); }, 400); // apply the search, go to page 1
    return () => clearTimeout(t); // cancel if the user keeps typing
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => setCatalogDebounced(catalogSearch.trim()), 500);
    return () => clearTimeout(t);
  }, [catalogSearch]);

  useEffect(() => {
    const term = catalogDebounced.trim();
    if (term.length < 2) return;
    let ignore = false;
    api.searchItunes(term)
      .then((data) => { if (!ignore) setCatalogResult({ key: term, data, error: "" }); })
      .catch((e) => { if (!ignore) setCatalogResult({ key: term, data: null, error: errMsg(e) }); });
    return () => { ignore = true; };
  }, [catalogDebounced]);

  useEffect(() => { // fetch songs whenever a filter changes
    let ignore = false; // lets us ignore out-of-date replies
    api.getSongs({ search: debounced, genre, sort, page, limit: 12 }) // ask the backend
      .then((d) => { if (!ignore) setSongResult({ key: queryKey, data: d, error: "" }); }) // show the songs
      .catch((e) => { if (!ignore) setSongResult({ key: queryKey, data: null, error: errMsg(e) }); }); // show the error
    return () => { ignore = true; }; // a newer request replaced this one
  }, [debounced, genre, sort, page, reload, queryKey]);

  useEffect(() => { // load my playlists for the "add" menu
    if (!user) return; // logged out: none
    let ignore = false;
    api.getPlaylists()
      .then((items) => { if (!ignore) setPlaylistResult({ userId: user._id, playlists: items, error: "" }); })
      .catch((e) => { if (!ignore) setPlaylistResult({ userId: user._id, playlists: [], error: errMsg(e) }); });
    return () => { ignore = true; };
  }, [user]);

  const flash = (msg: string) => { // show a message for 2.5 seconds
    setNotice(msg); // show it
    setTimeout(() => setNotice(""), 2500); // hide it later
  };

  const addToPlaylist = async (playlistId: string, songId: string) => { // add a song to a playlist
    try { // try it
      await api.addSong(playlistId, songId); // call the backend
      flash("Added to playlist ✓"); // success message
    } catch (e) { // it failed
      flash(errMsg(e)); // show why
    }
  };

  const removeSong = async (song: Song) => { // delete a song
    if (!window.confirm(`Delete "${song.title}"?`)) return; // ask first
    try { // try it
      await api.deleteSong(song._id); // call the backend
      setReload((n) => n + 1); // refresh the list
    } catch (e) { // it failed
      flash(errMsg(e)); // show why
    }
  };

  const updateCover = async (song: Song, coverImage: string) => {
    try {
      const updated = await api.updateSong(song._id, { coverImage });
      setSongResult((current) => current && current.key === queryKey ? {
        ...current,
        data: current.data && {
          ...current.data,
          songs: current.data.songs.map((item) => item._id === song._id ? { ...item, coverImage: updated.coverImage } : item),
        },
      } : current);
      if (updated.coverImage) updateSongArtwork(song._id, updated.coverImage);
      flash("Artwork updated");
      return true;
    } catch (e) {
      flash(errMsg(e));
      return false;
    }
  };

  const songs = data?.songs ?? []; // the songs to display

  return ( // the home page
    <>
      {/* big headline area */}
      <section className="hero">
        {/* gradient headline */}
        <h1>Discover music <span className="grad-text">made by people</span></h1>
        {/* short description */}
        <p className="muted">Search, stream and collect songs from musicians around the world.</p>
      </section>
      {/* search and filter controls */}
      <div className="toolbar">
        {/* search by title */}
        <input className="input grow" placeholder="Search songs…" value={search} onChange={(e) => setSearch(e.target.value)} />
        {/* filter by genre */}
        <input className="input" placeholder="Genre" value={genre} onChange={(e) => { setGenre(e.target.value); setPage(1); }} />
        {/* choose the sort order */}
        <select className="input" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          {/* newest first */}
          <option value="-createdAt">Newest</option>
          {/* oldest first */}
          <option value="createdAt">Oldest</option>
          {/* A to Z */}
          <option value="title">Title A–Z</option>
          {/* Z to A */}
          <option value="-title">Title Z–A</option>
        </select>
      </div>
      {/* show an error if the fetch failed */}
      {error && <p className="error">{error}</p>}
      {playlistError && <p className="error">{playlistError}</p>}
      {/* loading message */}
      {loading && <p className="empty">Loading songs…</p>}
      {/* nothing found */}
      {!loading && !error && songs.length === 0 && <p className="empty">No songs found.</p>}
      {/* the grid of song cards */}
      <div className="grid">
        {/* one card per song */}
        {songs.map((s) => <SongCard key={s._id} song={s} list={songs} playlists={playlists} onAdd={addToPlaylist} onDelete={removeSong} onUpdateCover={updateCover} />)}
      </div>
      {/* page buttons, only if there is more than one page */}
      {data && data.pages > 1 && (
        <div className="pager">
          {/* previous page */}
          <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          {/* "Page 2 of 5" */}
          <span className="muted">Page {data.page} of {data.pages}</span>
          {/* next page */}
          <button className="btn ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}
      <section className="panel catalog-panel">
        <div className="catalog-heading">
          <div>
            <h2>Apple Music catalog</h2>
            <p className="muted">Find tracks in the iTunes Store, stream a short preview, or open the full listing.</p>
          </div>
          <input className="input catalog-search" placeholder="Search Apple Music…" value={catalogSearch} onChange={(e) => setCatalogSearch(e.target.value)} />
        </div>
        {catalogSearch.trim().length > 0 && catalogSearch.trim().length < 2 && <p className="muted">Enter at least 2 characters to search.</p>}
        {catalogLoading && <p className="empty">Searching the Apple Music catalog…</p>}
        {catalogError && <p className="error">{catalogError}</p>}
        {catalogData && catalogDebounced.length >= 2 && catalogData.results.length === 0 && !catalogError && <p className="empty">No Apple Music results found.</p>}
        {catalogData && catalogData.results.length > 0 && (
          <>
            <p className="muted catalog-attribution">{catalogData.resultCount} results · Catalog content provided courtesy of iTunes.</p>
            <div className="grid">
              {catalogData.results.map((track) => <ItunesTrackCard key={track.trackId} track={track} />)}
            </div>
          </>
        )}
      </section>
      {/* small pop-up message */}
      {notice && <div className="toast">{notice}</div>}
    </>
  );
}