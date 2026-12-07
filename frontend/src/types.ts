// The three roles our backend understands
export type Role = "user" | "musician" | "admin";

// A user as returned by the API
export interface User {
  _id: string; // MongoDB id of the user
  username: string; // display name
  email: string; // login email
  role: Role; // permission level
  token?: string; // login token (only present right after login/register/update)
}

// The small "uploader" object the API attaches to every song
export interface Uploader {
  _id: string; // uploader's id
  username: string; // uploader's name
  role: Role; // uploader's role
}

// A song as returned by the API
export interface Song {
  _id: string; // song id
  title: string; // song name
  artist: string; // artist name
  album?: string; // optional album
  genre?: string; // optional genre
  duration?: number; // length in seconds
  releaseYear?: number; // optional release year
  audioUrl?: string; // Cloudinary link to the audio file
  coverImage?: string; // original album artwork URL
  uploadedBy: Uploader | null; // who uploaded it
}

// One page of song results
export interface SongPage {
  total: number; // how many songs match
  page: number; // current page number
  pages: number; // total number of pages
  songs: Song[]; // the songs on this page
}

// A playlist in the list view (songs are only ids here)
export interface Playlist {
  _id: string; // playlist id
  name: string; // playlist name
  description?: string; // optional description
  owner: string; // owner's user id
  songs: string[]; // ids of the songs inside
}

// A single playlist with full song details
export interface PlaylistDetail extends Omit<Playlist, "songs"> {
  songs: Song[]; // full song objects
}

export interface ItunesTrack {
  trackId: number;
  title: string;
  artist: string;
  album: string;
  artworkUrl?: string;
  storeUrl: string;
  previewUrl?: string;
  durationMs: number | null;
  genre: string;
  releaseDate: string;
}

export interface ItunesSearchResult {
  resultCount: number;
  results: ItunesTrack[];
}
