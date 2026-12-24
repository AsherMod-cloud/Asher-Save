/* Asher-Save — frontend logic */
(() => {
  "use strict";

  const PLATFORMS = {
    tiktok: { name: "TikTok", logo: "assets/platforms/tiktok.svg" },
    instagram: { name: "Instagram", logo: "assets/platforms/instagram.svg" },
    facebook: { name: "Facebook", logo: "assets/platforms/facebook.svg" },
    x: { name: "X (Twitter)", logo: "assets/platforms/x.svg" },
  };

  const PLATFORM_ALIASES = { twitter: "x", ig: "instagram", fb: "facebook" };

  const AUDIO_EXT = new Set(["mp3", "m4a", "aac", "wav", "ogg", "opus", "flac"]);
  const IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif"]);

  const els = {
    html: document.documentElement,
    form: document.getElementById("download-form"),
    input: document.getElementById("url-input"),
    pasteBtn: document.getElementById("paste-btn"),
    detected: document.getElementById("detected-platform"),
    fieldError: document.getElementById("url-error"),
    submitBtn: document.getElementById("submit-btn"),
    resultRegion: document.getElementById("result-region"),
    statusRegion: document.getElementById("status-region"),
    themeToggle: document.getElementById("theme-toggle"),
    themeMeta: document.getElementById("theme-color-meta"),
    toast: document.getElementById("toast"),
    serverStatus: document.getElementById("server-status"),
    serverStatusText: document.getElementById("server-status-text"),
  };

  const state = {
    loading: false,
    lastUrl: "",
    toastTimer: null,
  };

  /* ---------- Helpers ---------- */
  const icon = (name, extraClass = "") =>
    `<svg class="icon${extraClass ? " " + extraClass : ""}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function cleanText(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }

  function capitalize(value) {
    const text = cleanText(value);
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
  }

  function parseUrl(raw) {
    try {
      const url = new URL(String(raw || "").trim());
      if (url.protocol !== "http:" && url.protocol !== "https:") return null;
      return url;
    } catch {
      return null;
    }
  }

  function sanitizeHttpUrl(value) {
    const url = parseUrl(value);
    return url ? url.href : "";
  }

  function detectPlatform(raw) {
    const url = parseUrl(raw);
    if (!url) return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const on = (domain) => host === domain || host.endsWith("." + domain);

    if (on("tiktok.com")) return "tiktok";
    if (on("instagram.com") || on("instagr.am")) return "instagram";
    if (on("facebook.com") || on("fb.watch") || on("fb.com")) return "facebook";
    if (on("x.com") || on("twitter.com")) return "x";
    return null;
  }

  function normalizePlatform(value) {
    const key = String(value || "").trim().toLowerCase();
    if (!key) return null;
    const alias = PLATFORM_ALIASES[key] || key;
    return PLATFORMS[alias] ? alias : null;
  }

  function formatDuration(value) {
    const total = Math.round(Number(value));
    if (!Number.isFinite(total) || total <= 0) return "";
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
  }

  function formatSize(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return "";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let i = 0;
    let value = n;
    while (value >= 1024 && i < units.length - 1) {
      value /= 1024;
      i += 1;
    }
    return `${value.toFixed(i >= 2 ? 1 : 0)} ${units[i]}`;
  }

  function formatMediaType(value) {
    const key = cleanText(value).toLowerCase();
    if (!key) return "";
    const map = { video: "Video", audio: "Audio", image: "Gambar", photo: "Foto", gif: "GIF" };
    return map[key] || capitalize(key);
  }

  function detectKind(typeRaw, ext) {
    const type = String(typeRaw || "").toLowerCase();
    const extension = String(ext || "").toLowerCase();
    if (type.includes("audio") || AUDIO_EXT.has(extension)) return "audio";
    if (type.includes("image") || type.includes("photo") || IMAGE_EXT.has(extension)) return "image";
    return "video";
  }

  function announce(message) {
    if (!els.statusRegion) return;
    els.statusRegion.textContent = message;
  }

  const ERROR_TRANSLATIONS = [
    [/temporary processing failure/i, "Layanan sumber sedang gagal memproses tautan ini. Coba lagi beberapa saat lagi."],
    [/website is not supported/i, "Platform atau tautan ini belum didukung oleh layanan sumber."],
  ];

  function friendlyError(message) {
    const text = cleanText(message);
    if (!text) return "Gagal memproses tautan. Coba lagi beberapa saat lagi.";
    for (const [pattern, translated] of ERROR_TRANSLATIONS) {
      if (pattern.test(text)) return translated;
    }
    return text;
  }

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 3200);
  }

  async function copyText(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      /* fall through to legacy copy */
    }
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "0";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      area.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }

  /* ---------- Field validation ---------- */
  function showFieldError(message) {
    els.fieldError.innerHTML = `${icon("alert")}<span>${esc(message)}</span>`;
    els.fieldError.hidden = false;
    els.input.setAttribute("aria-invalid", "true");
  }

  function clearFieldError() {
    els.fieldError.hidden = true;
    els.fieldError.innerHTML = "";
    els.input.setAttribute("aria-invalid", "false");
  }

  function validateInput(raw) {
    const value = String(raw || "").trim();
    if (!value) {
      return { ok: false, message: "Tempel tautan video terlebih dahulu." };
    }
    const url = parseUrl(value);
    if (!url) {
      return { ok: false, message: "Format URL tidak valid. Pastikan tautan lengkap dan dimulai dengan https://" };
    }
    const platform = detectPlatform(value);
    if (!platform) {
      return { ok: false, message: "Platform belum didukung. Gunakan tautan dari TikTok, Instagram, Facebook, atau X." };
    }
    return { ok: true, url: url.href, platform };
  }

  function updateDetected() {
    const platform = detectPlatform(els.input.value);
    if (!platform) {
      els.detected.hidden = true;
      els.detected.innerHTML = "";
      return;
    }
    const meta = PLATFORMS[platform];
    els.detected.innerHTML = `<img src="${esc(meta.logo)}" alt="" width="13" height="13"><span>${esc(meta.name)} terdeteksi</span>`;
    els.detected.hidden = false;
  }

  /* ---------- Loading state ---------- */
  function setLoading(loading) {
    state.loading = loading;
    els.submitBtn.disabled = loading;
    els.submitBtn.setAttribute("aria-busy", loading ? "true" : "false");
    els.pasteBtn.disabled = loading;
    const label = els.submitBtn.querySelector(".btn-label");
    const loadingEl = els.submitBtn.querySelector(".btn-loading");
    if (label) label.hidden = loading;
    if (loadingEl) loadingEl.hidden = !loading;
  }

  /* ---------- Result rendering ---------- */
  function renderIdle() {
    els.resultRegion.innerHTML = `
      <div class="state-panel state-panel--idle">
        <span class="state-icon" aria-hidden="true">${icon("info")}</span>
        <div>
          <p class="state-title">Hasil akan muncul di sini</p>
          <p class="state-text">Tempel tautan dari TikTok, Instagram, Facebook, atau X, lalu tekan <strong>Unduh Sekarang</strong>.</p>
        </div>
      </div>`;
  }

  function renderLoading() {
    els.resultRegion.innerHTML = `
      <div class="skeleton-card" aria-hidden="true">
        <div class="sk sk-thumb"></div>
        <div class="sk sk-line sk-line--lg"></div>
        <div class="sk sk-line sk-line--md"></div>
        <div class="sk sk-row"></div>
        <div class="sk sk-row"></div>
      </div>
      <p class="skeleton-status" style="margin-top:10px">
        <span class="spinner" aria-hidden="true"></span>
        <span>Mengambil data media dari Asher-Save…</span>
      </p>`;
  }

  function renderError(message) {
    els.resultRegion.innerHTML = `
      <div class="state-panel state-panel--error" role="alert">
        <span class="state-icon" aria-hidden="true">${icon("alert")}</span>
        <div>
          <p class="state-title">Gagal memproses tautan</p>
          <p class="state-text">${esc(message)}</p>
          <div class="state-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="retry">
              ${icon("refresh")} Coba lagi
            </button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="reset">Ganti tautan</button>
          </div>
        </div>
      </div>`;
  }

  function renderResult(data, sourceUrl) {
    const platformKey = normalizePlatform(data.platform) || detectPlatform(sourceUrl);
    const platform = platformKey ? PLATFORMS[platformKey] : null;
    const platformName = platform ? platform.name : (data.platform ? capitalize(data.platform) : "Media");
    const thumb = sanitizeHttpUrl(data.thumbnail);
    const title = cleanText(data.title) || "Media tanpa judul";
    const author = cleanText(data.author).replace(/^@+/, "");
    const duration = formatDuration(data.duration);
    const mediaType = formatMediaType(data.media_type);
    const formats = (Array.isArray(data.formats) ? data.formats : []).filter(
      (item) => item && typeof item === "object"
    );

    const rows = formats.map((f) => {
      const quality = cleanText(f.quality) || cleanText(f.resolution) || cleanText(f.label) || "Standar";
      const ext = (cleanText(f.format) || cleanText(f.ext) || "FILE").toUpperCase();
      const typeRaw = cleanText(f.type);
      const kind = detectKind(typeRaw, ext);
      const iconName = kind === "audio" ? "music" : kind === "image" ? "image" : "video";
      const qualityLower = quality.toLowerCase();
      const subParts = [];

      if (kind === "video") {
        subParts.push("Video");
        if (f.has_audio === true) subParts.push("dengan audio");
        if (f.has_audio === false) subParts.push("tanpa audio");
      } else if (kind === "audio") {
        if (!qualityLower.includes("audio") && !qualityLower.includes("mp3")) subParts.push("Audio");
      } else if (!qualityLower.includes("gambar") && !qualityLower.includes("image")) {
        subParts.push("Gambar");
      }
      const size = formatSize(f.filesize != null ? f.filesize : f.size);
      if (size) subParts.push(size);

      const url = sanitizeHttpUrl(f.download_url || f.url);
      const downloadControl = url
        ? `<a class="btn btn-primary btn-sm format-download" href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow" download data-action="download" aria-label="Unduh ${esc(quality)} ${esc(ext)}">${icon("download")}<span class="format-btn-text">Unduh</span></a>`
        : `<span class="btn btn-ghost btn-sm format-download" aria-disabled="true">N/A</span>`;

      return `
        <li class="format-row">
          <span class="format-icon format-icon--${kind}" aria-hidden="true">${icon(iconName)}</span>
          <div class="format-main">
            <div class="format-top">
              <span class="format-quality">${esc(quality)}</span>
              <span class="format-ext">${esc(ext)}</span>
            </div>
            ${subParts.length ? `<p class="format-sub">${esc(subParts.join(" · "))}</p>` : ""}
          </div>
          ${downloadControl}
        </li>`;
    }).join("");

    const placeholder = `<div class="result-placeholder">${icon("image")}<span>Pratinjau tidak tersedia</span></div>`;
    const mediaMarkup = thumb
      ? `<img src="${esc(thumb)}" alt="Pratinjau media: ${esc(title)}" referrerpolicy="no-referrer" decoding="async" data-thumb>`
      : placeholder;

    const platformBadge = `<span class="badge badge-platform">${
      platform ? `<img src="${esc(platform.logo)}" alt="">` : ""
    }<span>${esc(platformName)}</span></span>`;

    const metaItems = [];
    if (author) metaItems.push(`<li>@${esc(author)}</li>`);
    if (mediaType) metaItems.push(`<li>${esc(mediaType)}</li>`);
    metaItems.push(`<li>${formats.length} format</li>`);

    const formatsMarkup = formats.length
      ? `<h4 class="formats-title">Pilih format</h4>
         <ul class="format-list" role="list">${rows}</ul>`
      : `<div class="state-panel state-panel--warning" style="margin-top:14px">
           <span class="state-icon" aria-hidden="true">${icon("info")}</span>
           <div>
             <p class="state-title">Format tidak tersedia</p>
             <p class="state-text">Tautan berhasil dibaca, tetapi tidak ada format yang bisa diunduh. Coba tautan lain.</p>
           </div>
         </div>`;

    els.resultRegion.innerHTML = `
      <article class="result-card" aria-labelledby="result-title">
        <div class="result-media">
          ${mediaMarkup}
          ${platformBadge}
          ${duration ? `<span class="badge badge-duration" aria-label="Durasi ${esc(duration)}">${esc(duration)}</span>` : ""}
        </div>
        <div class="result-body">
          <h3 class="result-title" id="result-title" tabindex="-1">${esc(title)}</h3>
          <ul class="result-meta" role="list">${metaItems.join("")}</ul>
          ${formatsMarkup}
          <div class="result-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-action="copy-source">
              ${icon("copy")} Salin tautan
            </button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="reset">
              ${icon("refresh")} Unduh link lain
            </button>
          </div>
        </div>
      </article>`;

    const img = els.resultRegion.querySelector("[data-thumb]");
    if (img) {
      img.addEventListener("error", () => {
        const fallback = document.createElement("div");
        fallback.className = "result-placeholder";
        fallback.innerHTML = `${icon("image")}<span>Pratinjau tidak tersedia</span>`;
        img.replaceWith(fallback);
      }, { once: true });
    }

    const heading = els.resultRegion.querySelector(".result-title");
    if (heading) {
      heading.focus({ preventScroll: true });
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() => {
        els.resultRegion.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
      });
    }
  }

  /* ---------- Submit flow ---------- */
  async function handleSubmit() {
    if (state.loading) return;

    const check = validateInput(els.input.value);
    if (!check.ok) {
      showFieldError(check.message);
      announce(check.message);
      els.input.focus();
      return;
    }

    clearFieldError();
    state.lastUrl = check.url;
    setLoading(true);
    renderLoading();
    announce("Sedang mengambil data media.");

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 35000);

    try {
      const res = await fetch("/api/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ url: check.url }),
        signal: controller.signal,
      });

      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok || !data || data.status !== true) {
        const message = data && data.error
          ? friendlyError(data.error)
          : `Gagal memproses tautan (HTTP ${res.status}).`;
        throw new Error(message);
      }

      setLoading(false);
      renderResult(data, check.url);
      announce("Media ditemukan. Pilih format yang ingin diunduh.");
    } catch (err) {
      setLoading(false);

      let message;
      if (err && err.name === "AbortError") {
        message = "Permintaan memakan waktu terlalu lama. Coba lagi beberapa saat.";
      } else if (err && err.name === "TypeError") {
        message = "Tidak dapat terhubung ke server Asher-Save. Pastikan server berjalan, lalu coba lagi.";
      } else {
        message = (err && err.message) || "Terjadi kesalahan saat memproses tautan.";
      }

      renderError(message);
      announce(`Gagal memproses tautan. ${message}`);
    } finally {
      window.clearTimeout(timer);
    }
  }

  function resetTool() {
    clearFieldError();
    els.input.value = "";
    updateDetected();
    renderIdle();
    els.input.focus();
    announce("Kolom URL dikosongkan. Siap untuk tautan baru.");
  }

  /* ---------- Paste from clipboard ---------- */
  async function handlePaste() {
    if (state.loading) return;

    if (!navigator.clipboard || !navigator.clipboard.readText || !window.isSecureContext) {
      els.input.focus();
      showToast("Tempel manual: tekan lama kolom URL lalu pilih Tempel.");
      return;
    }

    try {
      const text = await navigator.clipboard.readText();
      const value = (text || "").trim();
      if (!value) {
        els.input.focus();
        showToast("Papan klip kosong.");
        return;
      }
      els.input.value = value;
      clearFieldError();
      updateDetected();
      els.input.focus();
      els.input.setSelectionRange(value.length, value.length);
      showToast("Tautan ditempel dari papan klip.");
    } catch {
      els.input.focus();
      showToast("Tidak bisa membaca papan klip. Tempel manual di kolom URL.");
    }
  }

  /* ---------- Result region actions ---------- */
  async function handleResultClick(event) {
    const actionEl = event.target.closest("[data-action]");
    if (!actionEl || !els.resultRegion.contains(actionEl)) return;
    const action = actionEl.dataset.action;

    if (action === "retry") {
      if (state.lastUrl) {
        els.input.value = state.lastUrl;
        updateDetected();
        handleSubmit();
      }
      return;
    }

    if (action === "reset") {
      resetTool();
      return;
    }

    if (action === "copy-source") {
      const ok = await copyText(state.lastUrl);
      showToast(ok ? "Tautan sumber disalin." : "Gagal menyalin. Salin manual dari kolom URL.");
      return;
    }

    if (action === "download") {
      const textEl = actionEl.querySelector(".format-btn-text");
      if (textEl && !actionEl.dataset.busy) {
        actionEl.dataset.busy = "1";
        const original = textEl.textContent;
        textEl.textContent = "Membuka…";
        window.setTimeout(() => {
          textEl.textContent = original;
          delete actionEl.dataset.busy;
        }, 2500);
      }
      announce("Membuka tautan unduhan di tab baru.");
    }
  }

  /* ---------- Theme ---------- */
  const themeMedia = window.matchMedia("(prefers-color-scheme: dark)");

  function applyTheme(theme, persist) {
    const next = theme === "dark" ? "dark" : "light";
    const isDark = next === "dark";
    els.html.dataset.theme = next;
    els.themeToggle.setAttribute("aria-pressed", String(isDark));
    els.themeToggle.setAttribute("aria-label", isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap");
    els.themeToggle.title = isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap";
    if (els.themeMeta) els.themeMeta.setAttribute("content", isDark ? "#0B0F19" : "#FFF1F2");
    if (persist) {
      try {
        localStorage.setItem("asher-theme", next);
      } catch {
        /* storage unavailable */
      }
    }
  }

  function toggleTheme() {
    const current = els.html.dataset.theme === "dark" ? "dark" : "light";
    applyTheme(current === "dark" ? "light" : "dark", true);
  }

  themeMedia.addEventListener("change", (event) => {
    let saved = null;
    try {
      saved = localStorage.getItem("asher-theme");
    } catch {
      saved = null;
    }
    if (saved !== "dark" && saved !== "light") {
      applyTheme(event.matches ? "dark" : "light", false);
    }
  });

  /* ---------- Server status ---------- */
  function setServerStatus(stateName, text) {
    els.serverStatus.dataset.state = stateName;
    els.serverStatusText.textContent = text;
  }

  async function checkServer() {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch("/api/health", {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok || !data || data.status !== true) throw new Error("offline");
      setServerStatus("online", "Server online");
    } catch {
      setServerStatus("offline", "Server offline");
    } finally {
      window.clearTimeout(timer);
    }
  }

  /* ---------- Init & events ---------- */
  applyTheme(els.html.dataset.theme, false);

  els.themeToggle.addEventListener("click", toggleTheme);

  els.form.addEventListener("submit", (event) => {
    event.preventDefault();
    handleSubmit();
  });

  els.input.addEventListener("input", () => {
    if (!els.fieldError.hidden) clearFieldError();
    updateDetected();
  });

  els.pasteBtn.addEventListener("click", handlePaste);

  els.resultRegion.addEventListener("click", handleResultClick);

  document.querySelectorAll('a[href="#downloader"]').forEach((link) => {
    link.addEventListener("click", () => {
      window.setTimeout(() => {
        els.input.focus({ preventScroll: true });
      }, 380);
    });
  });

  checkServer();
})();
