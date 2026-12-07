import type { ItunesSearchResult, Playlist, PlaylistDetail, Role, Song, SongPage, User } from "./types"; // data shapes

const BASE: string = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8081" : ""); // backend address

export const getToken = (): string | null => localStorage.getItem("token"); // read the saved login token

export function setToken(token: string | null): void { // save or clear the login token
  if (token) localStorage.setItem("token", token); // save it in the browser
  else localStorage.removeItem("token"); // remove it (logout)
}

// What we send when adding a song
export interface NewSong {
  title: string; // required
  artist: string; // required
  album?: string; // optional
  genre?: string; // optional
  duration?: number; // seconds
  releaseYear?: number; // optional
  audioUrl: string; // Cloudinary link
  coverImage?: string; // optional manual artwork override
}

// One function that every API call goes through
async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}; // request headers
  const token = getToken(); // current token (if logged in)
  if (token) headers.Authorization = `Bearer ${token}`; // prove who we are
  if (body !== undefined) headers["Content-Type"] = "application/json"; // we send JSON
  const res = await fetch(`${BASE}${path}`, { // send the request
    method, // GET, POST, PUT or DELETE
    headers, // the headers built above
    body: body !== undefined ? JSON.stringify(body) : undefined, // data as JSON text
  });
  const data = await res.json().catch(() => ({})); // read the reply (empty object if it isn't JSON)
  if (!res.ok) throw new Error((data as { message?: string }).message ?? "Request failed"); // show the backend's message
  return data as T; // hand the data back
}

// One tidy function per backend endpoint
export const api = {
  register: (b: { username: string; email: string; password: string; role: Role }) =>
    request<User>("/api/auth/register", "POST", b), // create an account
  login: (b: { email: string; password: string }) =>
    request<User>("/api/auth/login", "POST", b), // log in
  me: () => request<User>("/api/auth/me"), // who am I?
  updateMe: (b: { username?: string; email?: string; password?: string; currentPassword?: string }) =>
    request<User>("/api/auth/me", "PUT", b), // edit my account
  deleteMe: (password: string) =>
    request<{ message: string }>("/api/auth/me", "DELETE", { password }), // delete my account

  searchItunes: (term: string, country = "US") => {
    const q = new URLSearchParams({ term, country, limit: "12" });
    return request<ItunesSearchResult>(`/api/catalog/itunes/search?${q.toString()}`);
  },
  getSongs: (params: Record<string, string | number>) => { // list and search songs
    const q = new URLSearchParams(); // builds ?a=1&b=2
    Object.entries(params).forEach(([k, v]) => { if (v !== "") q.set(k, String(v)); }); // skip empty filters
    return request<SongPage>(`/api/songs?${q.toString()}`); // call the API
  },
  createSong: (b: NewSong) => request<Song>("/api/songs", "POST", b), // add a song
  updateSong: (id: string, b: { coverImage?: string }) => request<Song>(`/api/songs/${id}`, "PUT", b), // edit song artwork
  fetchMissingArtwork: () => request<{ checked: number; matched: number; missing: number; failed: number }>("/api/songs/artwork/backfill", "POST"), // admin: look up existing songs
  deleteSong: (id: string) => request<{ message: string }>(`/api/songs/${id}`, "DELETE"), // delete a song

  getPlaylists: () => request<Playlist[]>("/api/playlists"), // my playlists
  createPlaylist: (b: { name: string; description?: string }) =>
    request<Playlist>("/api/playlists", "POST", b), // new playlist
  getPlaylist: (id: string) => request<PlaylistDetail>(`/api/playlists/${id}`), // one playlist with songs
  deletePlaylist: (id: string) =>
    request<{ message: string }>(`/api/playlists/${id}`, "DELETE"), // delete a playlist
  addSong: (id: string, songId: string) =>
    request<Playlist>(`/api/playlists/${id}/songs`, "POST", { songId }), // add a song to a playlist
  removeSong: (id: string, songId: string) =>
    request<Playlist>(`/api/playlists/${id}/songs/${songId}`, "DELETE"), // remove a song from a playlist

  getUsers: () => request<User[]>("/api/users"), // admin: all users
  setRole: (id: string, role: Role) => request<User>(`/api/users/${id}/role`, "PUT", { role }), // admin: change role
  deleteUser: (id: string) => request<{ message: string }>(`/api/users/${id}`, "DELETE"), // admin: delete user
};