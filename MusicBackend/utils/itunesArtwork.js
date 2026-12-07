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

const getHighQualityArtworkUrl = (url) => {
  if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return null;
  return url.replace(/\b\d+x\d+(?=bb)/i, "1000x1000");
};

const findBestMatch = (results, title, artist) => {
  let best = null;
  let bestScore = -1;

  for (const result of results) {
    if (!result.trackName || !result.artistName) continue;

    const titleScore = similarity(title, result.trackName);
    const artistScore = similarity(artist, result.artistName);
    if (titleScore < 0.8 || artistScore < 0.8) continue;

    const score = titleScore * 0.6 + artistScore * 0.4;
    if (score > bestScore) {
      best = result;
      bestScore = score;
    }
  }

  return best;
};

const recentItunesRequests = [];
const APPLE_REQUESTS_PER_MINUTE = 18;

const searchItunes = async (term, { country = "US", limit = 25 } = {}) => {
  const cleanTerm = String(term ?? "").trim().slice(0, 100);
  if (!cleanTerm) return [];

  const countryCode = /^[a-z]{2}$/i.test(country) ? country.toUpperCase() : "US";
  const resultLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 25, 1), 50);
  const now = Date.now();
  while (recentItunesRequests.length && recentItunesRequests[0] <= now - 60_000) recentItunesRequests.shift();
  if (recentItunesRequests.length >= APPLE_REQUESTS_PER_MINUTE) {
    const error = new Error("iTunes Search API rate limit reached. Wait a minute and try again.");
    error.statusCode = 429;
    throw error;
  }
  recentItunesRequests.push(now);

  const params = new URLSearchParams({
    term: cleanTerm,
    country: countryCode,
    entity: "song",
    media: "music",
    limit: String(resultLimit),
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(`https://itunes.apple.com/search?${params}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`iTunes Search API returned ${response.status}`);
    const data = await response.json();
    return Array.isArray(data.results) ? data.results : [];
  } finally {
    clearTimeout(timeout);
  }
};

const lookupArtwork = async (title, artist) => {
  if (!String(title ?? "").trim() || !String(artist ?? "").trim()) return null;
  const results = await searchItunes(`${title} ${artist}`, { limit: 25 });
  const match = findBestMatch(results, title, artist);
  return getHighQualityArtworkUrl(match?.artworkUrl600 ?? match?.artworkUrl100);
};

module.exports = { findBestMatch, getHighQualityArtworkUrl, lookupArtwork, searchItunes };
