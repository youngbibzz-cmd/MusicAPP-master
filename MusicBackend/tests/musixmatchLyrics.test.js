const test = require("node:test");
const assert = require("node:assert/strict");
const { findBestTrack, getLyricsForSong } = require("../utils/musixmatchLyrics");

const mockResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: () => null },
  json: async () => body,
});

const envelope = (body, statusCode = 200) => ({
  message: { header: { status_code: statusCode }, body },
});

const withProvider = async (fetchMock, run) => {
  const originalFetch = global.fetch;
  const originalKey = process.env.LYRICS_API_KEY;
  global.fetch = fetchMock;
  process.env.LYRICS_API_KEY = "test-key";
  try {
    await run();
  } finally {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.LYRICS_API_KEY;
    else process.env.LYRICS_API_KEY = originalKey;
  }
};

test("matches lyrics by both title and artist, not title alone", () => {
  const results = [
    { track: { track_name: "Halo", artist_name: "Unrelated Artist" } },
    { track: { track_name: "Hello", artist_name: "Beyonce" } },
    { track: { track_name: "Halo", artist_name: "Beyoncé", track_id: 17 } },
  ];

  assert.equal(findBestTrack(results, "Halo", "Beyonce").track_id, 17);
  assert.equal(findBestTrack(results.slice(0, 2), "Halo", "Beyonce"), null);
});

test("prefers synchronized lyrics and returns provider attribution and tracking", async () => {
  await withProvider(async (input) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/track.search")) {
      assert.equal(url.searchParams.get("q_track"), "Halo");
      assert.equal(url.searchParams.get("q_artist"), "Beyonce");
      return mockResponse(envelope({ track_list: [{ track: {
        track_id: 17,
        commontrack_id: 18,
        track_name: "Halo",
        artist_name: "Beyonce",
        track_length: 261,
      } }] }));
    }
    if (url.pathname.endsWith("/track.subtitle.get")) {
      return mockResponse(envelope({ subtitle: {
        subtitle_body: "[00:01.00]First line\n[00:02.00]Second line",
        lyrics_copyright: "Lyrics powered by www.musixmatch.com",
        pixel_tracking_url: "https://tracking.musixmatch.com/t1.0/m_img/example",
      } }));
    }
    assert.fail(`Unexpected endpoint: ${url.pathname}`);
  }, async () => {
    const lyrics = await getLyricsForSong({ title: "Halo", artist: "Beyonce", duration: 261 });
    assert.equal(lyrics.available, true);
    assert.equal(lyrics.synced, true);
    assert.match(lyrics.lyrics, /^\[00:01\.00\]/);
    assert.match(lyrics.copyright, /musixmatch/i);
    assert.match(lyrics.pixelTrackingUrl, /^https:\/\/tracking\.musixmatch\.com\//);
  });
});

test("falls back to plain lyrics when synchronized lyrics are not available", async () => {
  await withProvider(async (input) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/track.search")) {
      return mockResponse(envelope({ track_list: [{ track: {
        track_id: 27,
        commontrack_id: 28,
        track_name: "Unique Plain Song",
        artist_name: "Test Artist",
      } }] }));
    }
    if (url.pathname.endsWith("/track.subtitle.get")) {
      return mockResponse(envelope(null, 404), 404);
    }
    if (url.pathname.endsWith("/track.lyrics.get")) {
      assert.equal(url.searchParams.get("commontrack_id"), "28");
      return mockResponse(envelope({ lyrics: {
        lyrics_body: "Plain lyric line",
        lyrics_copyright: "Lyrics powered by www.musixmatch.com",
        pixel_tracking_url: "https://tracking.musixmatch.com/t1.0/m_img/plain",
      } }));
    }
    assert.fail(`Unexpected endpoint: ${url.pathname}`);
  }, async () => {
    const lyrics = await getLyricsForSong({ title: "Unique Plain Song", artist: "Test Artist" });
    assert.equal(lyrics.available, true);
    assert.equal(lyrics.synced, false);
    assert.equal(lyrics.lyrics, "Plain lyric line");
  });
});

test("does not display restricted lyrics", async () => {
  await withProvider(async (input) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/track.search")) {
      return mockResponse(envelope({ track_list: [{ track: {
        track_id: 37,
        commontrack_id: 38,
        track_name: "Unique Restricted Song",
        artist_name: "Test Artist",
      } }] }));
    }
    return mockResponse(envelope({ subtitle: {
      subtitle_body: "[00:01.00]Restricted text",
      restricted: 1,
      lyrics_copyright: "Unfortunately we're not authorized to show these lyrics.",
      pixel_tracking_url: "https://tracking.musixmatch.com/t1.0/m_img/restricted",
    } }));
  }, async () => {
    const lyrics = await getLyricsForSong({ title: "Unique Restricted Song", artist: "Test Artist" });
    assert.equal(lyrics.available, false);
    assert.equal(lyrics.lyrics, null);
  });
});

test("caches retrieved lyrics briefly to avoid repeat provider requests", async () => {
  let requests = 0;
  await withProvider(async (input) => {
    requests += 1;
    const url = new URL(input);
    if (url.pathname.endsWith("/track.search")) {
      return mockResponse(envelope({ track_list: [{ track: {
        track_id: 47,
        track_name: "Unique Cached Song",
        artist_name: "Test Artist",
      } }] }));
    }
    return mockResponse(envelope({ subtitle: {
      subtitle_body: "[00:01.00]Cached line",
      lyrics_copyright: "Lyrics powered by www.musixmatch.com",
      pixel_tracking_url: "https://tracking.musixmatch.com/t1.0/m_img/cached",
    } }));
  }, async () => {
    const song = { title: "Unique Cached Song", artist: "Test Artist" };
    const first = await getLyricsForSong(song);
    const second = await getLyricsForSong(song);
    assert.deepEqual(second, first);
    assert.equal(requests, 2);
  });
});
