/**
 * MediaSave Multi-Platform Video Downloader Scraper (X, Instagram, Facebook, TikTok)
 * Source: https://mediasave.site/
 * Author: AlwaysLennz / Nakano Team
 *
 *   node mediasave.js "https://vt.tiktok.com/ZS6e6k5jF/"
 */

const BASE_URL = "https://mediasave.site";

const DEFAULT_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function getSession() {
  const res = await fetch(`${BASE_URL}/`, {
    method: "GET",
    headers: {
      "User-Agent": DEFAULT_UA,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
  });

  if (!res.ok) {
    throw new Error(`Gagal membuka sesi MediaSave (HTTP ${res.status})`);
  }

  const html = await res.text();
  const csrfMatch = html.match(/<meta\s+name="csrf-token"\s+content="([^"]+)"/i);
  const csrfToken = csrfMatch ? csrfMatch[1] : "";

  const setCookies = res.headers.getSetCookie
    ? res.headers.getSetCookie()
    : [res.headers.get("set-cookie") || ""];
  const cookieHeader = setCookies
    .map((c) => String(c).split(";")[0].trim())
    .filter(Boolean)
    .join("; ");

  if (!csrfToken || !cookieHeader) {
    throw new Error("Gagal mendapatkan CSRF token atau cookie sesi MediaSave.");
  }

  return { csrfToken, cookieHeader };
}


async function resolveMedia(targetUrl) {
  const cleanUrl = String(targetUrl || "").trim();

  if (!cleanUrl) {
    throw new Error("Parameter URL wajib diisi.");
  }

  const startedAt = performance.now();

  try {
    const sessionStartedAt = performance.now();
    const { csrfToken, cookieHeader } = await getSession();

    console.log(
      `[Asher-Save] Session: ${(performance.now() - sessionStartedAt).toFixed(2)}ms`
    );

    const resolveStartedAt = performance.now();

    const res = await fetch(`${BASE_URL}/api/resolve`, {
      method: "POST",
      headers: {
        "User-Agent": DEFAULT_UA,
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-CSRF-Token": csrfToken,
        Cookie: cookieHeader,
        Origin: BASE_URL,
        Referer: `${BASE_URL}/`,
      },
      body: JSON.stringify({ url: cleanUrl }),
    });

    console.log(
      `[Asher-Save] Resolve API: ${(performance.now() - resolveStartedAt).toFixed(2)}ms`
    );

    const data = await res.json().catch(() => null);

    if (!res.ok || !data || !data.success) {
      console.log("[MediaSave] success:", data?.success);
      console.log("[MediaSave] error_code:", data?.error_code);
      console.log("[MediaSave] message:", data?.message);
      console.log("[MediaSave] platform:", data?.platform);
      console.log("[Asher-Save] Response keys:", data ? Object.keys(data) : null);
      console.log("[Asher-Save] Thumbnail:", data?.thumbnail);

      throw new Error(
        data?.message || `Gagal memproses URL di MediaSave (HTTP ${res.status})`
      );
    }

    const formats = (Array.isArray(data.formats) ? data.formats : []).map((f) => ({
      ...f,
      download_url:
        f.download_url && f.download_url.startsWith("/")
          ? `${BASE_URL}${f.download_url}`
          : f.download_url,
    }));

    return {
      status: true,
      creator: "VamxAPI",
      platform: data.platform || null,
      mediaType: data.media_type || null,
      title: data.title || null,
      author: data.author || null,
      duration: data.duration || null,
      thumbnail: data.thumbnail || null,
      formats,
    };
  } finally {
    console.log(
      `[Asher-Save] Total: ${(performance.now() - startedAt).toFixed(2)}ms`
    );
  }
}


// CLI Runner
if (require.main === module) {
  (async () => {
    const input = process.argv[2];
    if (!input) {
      console.log(
        JSON.stringify(
          {
            status: false,
            error: 'Parameter URL wajib diisi. Contoh: node mediasave.js "https://vt.tiktok.com/ZS6e6k5jF/"',
          },
          null,
          2
        )
      );
      process.exit(1);
    }

    try {
      const result = await resolveMedia(input);
      console.log(JSON.stringify(result, null, 2));
    } catch (err) {
      console.log(JSON.stringify({ status: false, error: err.message }, null, 2));
      process.exit(1);
    }
  })();
}

module.exports = { resolveMedia };
