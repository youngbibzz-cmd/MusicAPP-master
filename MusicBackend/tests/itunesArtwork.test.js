const test = require("node:test");
const assert = require("node:assert/strict");
const { findBestMatch, getHighQualityArtworkUrl, lookupArtwork } = require("../utils/itunesArtwork");

test("matches the closest result using both title and artist", () => {
  const results = [
    { trackName: "Halo", artistName: "Beyonce", artworkUrl100: "https://is1-ssl.mzstatic.com/image/100x100bb.jpg" },
    { trackName: "Halo", artistName: "Other Artist", artworkUrl100: "https://is1-ssl.mzstatic.com/image/200x200bb.jpg" },
    { trackName: "Hello", artistName: "Beyonce", artworkUrl100: "https://is1-ssl.mzstatic.com/image/300x300bb.jpg" },
  ];

  assert.equal(findBestMatch(results, "Halo", "Beyoncé"), results[0]);
});

test("rejects results without a reliable title and artist match", () => {
  assert.equal(findBestMatch([
    { trackName: "Halo", artistName: "Unrelated Artist" },
    { trackName: "Different Song", artistName: "Beyonce" },
  ], "Halo", "Beyonce"), null);
});

test("requests the largest artwork size available", () => {
  assert.equal(
    getHighQualityArtworkUrl("https://is1-ssl.mzstatic.com/image/thumb/100x100bb.jpg"),
    "https://is1-ssl.mzstatic.com/image/thumb/1000x1000bb.jpg",
  );
});

test("searches iTunes with the title and artist and returns the matched artwork", async () => {
  const originalFetch = global.fetch;
  let requestedUrl;
  global.fetch = async (url) => {
    requestedUrl = new URL(url);
    return {
      ok: true,
      json: async () => ({
        results: [{
          trackName: "Halo",
          artistName: "Beyonce",
          artworkUrl100: "https://is1-ssl.mzstatic.com/image/100x100bb.jpg",
        }],
      }),
    };
  };

  try {
    assert.equal(
      await lookupArtwork("Halo", "Beyoncé"),
      "https://is1-ssl.mzstatic.com/image/1000x1000bb.jpg",
    );
    assert.equal(requestedUrl.searchParams.get("term"), "Halo Beyoncé");
    assert.equal(requestedUrl.searchParams.get("entity"), "song");
  } finally {
    global.fetch = originalFetch;
  }
});
