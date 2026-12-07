const router = require("express").Router();
const asyncHandler = require("../middleware/asyncHandler");
const { searchItunes, getHighQualityArtworkUrl } = require("../utils/itunesArtwork");

const appleUrl = (value, allowedSuffixes) => {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    if (!allowedSuffixes.some((suffix) => url.hostname === suffix || url.hostname.endsWith(`.${suffix}`))) return undefined;
    url.protocol = "https:";
    return url.toString();
  } catch {
    return undefined;
  }
};

router.get("/search", asyncHandler(async (req, res) => {
  const term = String(req.query.term ?? "").trim();
  if (term.length < 2) return res.status(400).json({ message: "Search term must be at least 2 characters" });
  if (term.length > 100) return res.status(400).json({ message: "Search term must be 100 characters or fewer" });

  const country = String(req.query.country ?? "US");
  if (!/^[a-z]{2}$/i.test(country)) {
    return res.status(400).json({ message: "Country must be a two-letter code" });
  }
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 12, 1), 25);
  const results = await searchItunes(term, { country, limit });
  const tracks = results
    .filter((track) => track.wrapperType === "track" && track.kind === "song" && track.trackId && track.trackName && track.artistName)
    .map((track) => ({
      trackId: track.trackId,
      title: track.trackName,
      artist: track.artistName,
      album: track.collectionName ?? "",
      artworkUrl: appleUrl(getHighQualityArtworkUrl(track.artworkUrl600 ?? track.artworkUrl100), ["mzstatic.com"]),
      storeUrl: appleUrl(track.trackViewUrl, ["apple.com"]),
      previewUrl: appleUrl(track.previewUrl, ["apple.com"]),
      durationMs: Number.isFinite(track.trackTimeMillis) ? track.trackTimeMillis : null,
      genre: track.primaryGenreName ?? "",
      releaseDate: track.releaseDate ?? "",
    }))
    .filter((track) => track.storeUrl);

  res.set("Cache-Control", "no-store");
  res.json({ resultCount: tracks.length, results: tracks });
}));

module.exports = router;
