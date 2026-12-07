const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const lyricsCache = new Map();
let providerRetryAt = 0;

const normalize = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const similarity = (query, candidate) => {
  const left = normalize(query);
  const right = normalize(candidate);
  if (!left || !right) return 0;
  if (left === right) return 1;
  if (` ${right} `.includes(` ${left} `) || ` ${left} `.includes(` ${right} `)) return 0.9;

  const leftTokens = new Set(left.split(" "));
  const rightTokens = new Set(right.split(" "));
  const overlap = [...leftTokens].filter((token) => rightTokens.has(token)).length;
  return overlap / Math.max(leftTokens.size, rightTokens.size);
};

const findBestTrack = (trackList, title, artist, duration) => {
  let best = null;
  let bestScore = -1;

  for (const item of trackList) {
    const track = item.track ?? item;
    if (!track.track_name || !track.artist_name || Number(track.restricted) === 1) continue;

    const titleScore = similarity(title, track.track_name);
    const artistScore = similarity(artist, track.artist_name);
    if (titleScore < 0.8 || artistScore < 0.8) continue;

    const durationScore = duration && track.track_length
      ? Math.max(0, 1 - Math.abs(duration - track.track_length) / Math.max(duration, track.track_length))
      : 0.5;
    const score = titleScore * 0.5 + artistScore * 0.4 + durationScore * 0.1;
    if (score > bestScore) {
      best = track;
      bestScore = score;
    }
  }

  return best;
};

const getLyricsForSong = async (song) => {
  const key = [normalize(song.title), normalize(song.artist), song.duration ?? ""].join("|");
  const cached = lyricsCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;

  const promise = retrieveLyrics(song);
  if (lyricsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = lyricsCache.keys().next().value;
    if (oldestKey) lyricsCache.delete(oldestKey);
  }
  lyricsCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, promise });

  try {
    return await promise;
  } catch (error) {
    if (lyricsCache.get(key)?.promise === promise) lyricsCache.delete(key);
    throw error;
  }
};

const retrieveLyrics = async (song) => {
  const searchBody = await request("track.search", {
    q_track: song.title,
    q_artist: song.artist,
    page_size: "25",
  });
  const trackList = searchBody?.track_list ?? [];
  const track = findBestTrack(trackList, song.title, song.artist, song.duration);
  if (!track) return unavailableLyrics();

  if (Number(track.restricted) === 1) return unavailableLyrics();

  if (track.track_id) {
    const subtitleBody = await request("track.subtitle.get", {
      track_id: String(track.track_id),
      subtitle_format: "lrc",
      ...(song.duration > 0 && song.duration <= 3600
        ? { f_subtitle_length: String(Math.round(song.duration)), f_subtitle_length_max_deviation: "10" }
        : {}),
    });
    const subtitle = subtitleBody?.subtitle;
    const syncedText = subtitle?.subtitle_body;
    if (isRestricted(subtitle)) return unavailableLyrics();
    if (isDisplayable(subtitle, syncedText) && /\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/.test(syncedText)) {
      return {
        available: true,
        synced: true,
        lyrics: syncedText.trim(),
        copyright: subtitle.lyrics_copyright,
        pixelTrackingUrl: subtitle.pixel_tracking_url,
      };
    }
  }

  const lyricsParams = track.commontrack_id
    ? { commontrack_id: String(track.commontrack_id) }
    : track.track_isrc
      ? { track_isrc: track.track_isrc }
      : null;
  if (!lyricsParams) return unavailableLyrics();

  const lyricsBody = await request("track.lyrics.get", lyricsParams);
  const lyrics = lyricsBody?.lyrics;
  const plainText = lyrics?.lyrics_body;
  if (!isDisplayable(lyrics, plainText)) return unavailableLyrics();

  return {
    available: true,
    synced: false,
    lyrics: plainText.trim(),
    copyright: lyrics.lyrics_copyright,
    pixelTrackingUrl: lyrics.pixel_tracking_url,
  };
};

const isDisplayable = (record, text) =>
  !!text?.trim() &&
  !isRestricted(record) &&
  typeof record.lyrics_copyright === "string" &&
  record.lyrics_copyright.trim().length > 0 &&
  isTrackingUrl(record.pixel_tracking_url);

const isRestricted = (record) =>
  Number(record?.restricted) === 1 ||
  /not authorized to show|not available for display/i.test(record?.lyrics_copyright ?? "");

const isTrackingUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "tracking.musixmatch.com";
  } catch {
    return false;
  }
};

const unavailableLyrics = () => ({
  available: false,
  synced: false,
  lyrics: null,
  copyright: null,
  pixelTrackingUrl: null,
});

const request = async (endpoint, params) => {
  const apiKey = process.env.LYRICS_API_KEY;
  if (!apiKey) throw new Error("LYRICS_API_KEY is not configured");
  if (Date.now() < providerRetryAt) throw new Error("Musixmatch requests are temporarily rate-limited");

  const query = new URLSearchParams({ ...params, apikey: apiKey, format: "json" });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    let response;
    try {
      response = await fetch(`https://api.musixmatch.com/ws/1.1/${endpoint}?${query}`, {
        signal: controller.signal,
        headers: { Accept: "application/json", "User-Agent": "Wavelength/1.0" },
      });
    } catch {
      throw new Error("Musixmatch request failed");
    }

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("Musixmatch returned an invalid response");
    }

    const statusCode = Number(data?.message?.header?.status_code ?? response.status);
    if (statusCode === 404 || response.status === 404) return null;
    if (statusCode === 429 || statusCode === 503 || response.status === 429 || response.status === 503) {
      providerRetryAt = getRetryTime(response.headers.get("retry-after"));
      throw new Error("Musixmatch requests are temporarily rate-limited");
    }
    if (!response.ok || statusCode !== 200) throw new Error("Musixmatch request failed");

    return data?.message?.body ?? null;
  } finally {
    clearTimeout(timeout);
  }
};

const getRetryTime = (retryAfter) => {
  const seconds = Number(retryAfter);
  const retryAt = Number.isFinite(seconds) && seconds > 0
    ? Date.now() + seconds * 1000
    : Date.parse(retryAfter);
  return Number.isFinite(retryAt) && retryAt > Date.now()
    ? retryAt
    : Date.now() + 60 * 1000;
};

module.exports = { findBestTrack, getLyricsForSong };
