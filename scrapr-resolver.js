const scrapr = require('@coflyn/scrapr');

const PLATFORM_CATALOG = [
  { key: 'tiktok', name: 'TikTok', color: '#111111', domains: ['tiktok.com', 'vt.tiktok.com', 'vm.tiktok.com', 'tt.site'], methods: [scrapr.tiktok.tiktokio, scrapr.tiktok.snaptik, scrapr.tiktok.ssstik, scrapr.tiktok.savetik, scrapr.tiktok.tikdownloader] },
  { key: 'instagram', name: 'Instagram', color: '#E4405F', domains: ['instagram.com', 'instagr.am'], methods: [scrapr.instagram.direct, scrapr.instagram.snapsave, scrapr.instagram.indown, scrapr.instagram.snapinsta] },
  { key: 'youtube', name: 'YouTube', color: '#FF0000', domains: ['youtube.com', 'youtu.be', 'youtube-nocookie.com'], methods: [scrapr.youtube.ytmp3gg, scrapr.youtube.ytmp3] },
  { key: 'spotify', name: 'Spotify', color: '#1DB954', domains: ['spotify.com'], methods: [scrapr.spotify.spotisaver, scrapr.spotify.spotidown, scrapr.spotify.spotmate, scrapr.spotify.soundloaders] },
  { key: 'x', name: 'Twitter / X', color: '#111111', domains: ['x.com', 'twitter.com', 't.co'], methods: [scrapr.twitter.direct, scrapr.twitter.tweeload, scrapr.twitter.tvd, scrapr.twitter.savetwt] },
  { key: 'facebook', name: 'Facebook', color: '#1877F2', domains: ['facebook.com', 'fb.watch', 'fb.com'], methods: [scrapr.facebook.snapsave, scrapr.facebook.fdown] },
  { key: 'soundcloud', name: 'SoundCloud', color: '#FF5500', domains: ['soundcloud.com', 'on.soundcloud.com'], methods: [scrapr.soundcloud.direct, scrapr.soundcloud.klickaud] },
  { key: 'pinterest', name: 'Pinterest', color: '#E60023', domains: ['pinterest.com', 'pin.it'], methods: [scrapr.pinterest.direct, scrapr.pinterest.pindown] },
  { key: 'applemusic', name: 'Apple Music', color: '#FA2D48', domains: ['music.apple.com'], methods: [scrapr.applemusic.aplmate] },
  { key: 'bilibili', name: 'Bilibili', color: '#00AEEC', domains: ['bilibili.com', 'bilibili.tv', 'b23.tv'], methods: [scrapr.bilibili.direct] },
  { key: 'douyin', name: 'Douyin', color: '#111111', domains: ['douyin.com', 'v.douyin.com'], methods: [scrapr.douyin.direct] },
  { key: 'bandcamp', name: 'Bandcamp', color: '#1DA1F2', domains: ['bandcamp.com'], methods: [scrapr.bandcamp.direct, scrapr.bandcamp.bandcampdownloader] },
  { key: 'threads', name: 'Threads', color: '#111111', domains: ['threads.net'], methods: [scrapr.threads.threadster] },
  { key: 'pixiv', name: 'Pixiv', color: '#0096FA', domains: ['pixiv.net', 'pixivision.net'], methods: [scrapr.pixiv.ajax] },
  { key: 'rednote', name: 'RedNote', color: '#FF2442', domains: ['xiaohongshu.com', 'xhslink.com', 'rednote.com'], methods: [scrapr.rednote.direct] },
  { key: 'reddit', name: 'Reddit', color: '#FF4500', domains: ['reddit.com', 'redd.it'], methods: [scrapr.reddit.rapidsave] },
  { key: 'terabox', name: 'TeraBox', color: '#0061D5', domains: ['terabox.com', '1024terabox.com', 'teraboxapp.com'], methods: [scrapr.terabox.sechno] },
  { key: 'mediafire', name: 'MediaFire', color: '#1294F6', domains: ['mediafire.com'], methods: [scrapr.resolver.mediafire] },
  { key: 'sfile', name: 'Sfile', color: '#F25F4C', domains: ['sfile.co', 'sfile.mobi'], methods: [scrapr.resolver.sfile] },
  { key: 'safelinku', name: 'Safelinku', color: '#00A884', domains: ['safelinku.com', 'sfl.gl'], methods: [scrapr.resolver.safelinku] },
  { key: 'sub2unlock', name: 'Sub2Unlock', color: '#7C3AED', domains: ['sub2unlock.com', 'sub2unlock.io', 'sub4unlock.com', 'sub4unlock.io'], methods: [scrapr.resolver.sub2unlock] },
  { key: 'rekonise', name: 'Rekonise', color: '#FF6B35', domains: ['rekonise.com'], methods: [scrapr.resolver.rekonise] },
  { key: 'unshorten', name: 'Unshorten', color: '#334155', domains: ['bit.ly', 'tinyurl.com', 'goo.gl', 'is.gd', 'ow.ly', 'rb.gy', 'shorturl.at', 'amzn.to', 'buff.ly', 'dub.sh', 't.ly', 'cutt.ly'], methods: [scrapr.resolver.unshorten] },
  { key: 'pixeldrain', name: 'Pixeldrain', color: '#19A974', domains: ['pixeldrain.com'], methods: [scrapr.resolver.pixeldrain] },
  { key: 'catbox', name: 'Catbox', color: '#F59E0B', domains: ['catbox.moe', 'litter.catbox.moe'], methods: [scrapr.resolver.catbox] },
  { key: 'gdrive', name: 'Google Drive', color: '#4285F4', domains: ['drive.google.com', 'docs.google.com'], methods: [scrapr.resolver.gdrive] },
  { key: 'krakenfiles', name: 'Krakenfiles', color: '#0F172A', domains: ['krakenfiles.com'], methods: [scrapr.resolver.krakenfiles] },
  { key: 'doodstream', name: 'Doodstream', color: '#E11D48', domains: ['dood.to', 'doodstream.com', 'd000d.com', 'ds2play.com', 'dood.pm'], methods: [scrapr.resolver.doodstream] },
  { key: 'otakudesu', name: 'Otakudesu', color: '#F97316', domains: ['otakudesu.blog', 'otakudesu.cloud', 'otakudesu.best', 'otakudesu.lol'], methods: [scrapr.anime.otakudesu.scrape] },
  { key: 'gogoanime', name: 'Gogoanime', color: '#EF4444', domains: ['gogoanime.com', 'gogoanime3.co', 'gogoanimes.fi', 'gogoanime.me'], methods: [scrapr.anime.gogoanime.scrape] },
  { key: 'nimegami', name: 'Nimegami', color: '#8B5CF6', domains: ['nimegami.id'], methods: [scrapr.anime.nimegami.scrape] },
  { key: 'animetosho', name: 'AnimeTosho', color: '#0EA5E9', domains: ['animetosho.org'], methods: [scrapr.anime.animetosho.scrape] },
  { key: 'komikindo', name: 'Komikindo', color: '#EC4899', domains: ['komikindo.ch', 'komikindo.org', 'komikindo.net'], methods: [scrapr.comic.komikindo.scrape] },
  { key: 'komiku', name: 'Komiku', color: '#14B8A6', domains: ['komiku.org', 'komiku.id'], methods: [scrapr.comic.komiku.scrape] },
  { key: 'asurascans', name: 'Asura Scans', color: '#6366F1', domains: ['asurascans.com', 'asuracomic.net', 'asurascans.net'], methods: [scrapr.comic.asurascans.scrape] },
  { key: 'kiryuu', name: 'Kiryuu', color: '#DC2626', domains: ['kiryuu.org', 'kiryuu.id'], methods: [scrapr.comic.kiryuu.scrape] },
  { key: 'komikcast', name: 'Komikcast', color: '#22C55E', domains: ['komikcast.bz', 'komikcast.me', 'komikcast.com'], methods: [scrapr.comic.komikcast.scrape] },
  { key: 'mangadex', name: 'MangaDex', color: '#F97316', domains: ['mangadex.org'], methods: [scrapr.comic.mangadex.scrape] },
];

const byKey = new Map(PLATFORM_CATALOG.map((entry) => [entry.key, entry]));
const fallbackEntry = byKey.get('unshorten');

function hostMatches(host, domain) {
  return host === domain || host.endsWith(`.${domain}`);
}

function detectPlatform(raw) {
  let url;
  try { url = new URL(String(raw || '').trim()); } catch { return null; }
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  return PLATFORM_CATALOG.find((entry) => entry.domains.some((domain) => hostMatches(host, domain))) || fallbackEntry;
}

function extensionFromUrl(value) {
  try {
    const pathname = new URL(value).pathname;
    const match = pathname.match(/\.([a-z0-9]{2,5})$/i);
    return match ? match[1].toLowerCase() : '';
  } catch { return ''; }
}

function inferType(item, parentType) {
  const raw = String(item?.type || item?.media_type || parentType || '').toLowerCase();
  if (raw.includes('audio') || raw.includes('music') || raw.includes('mp3')) return 'audio';
  if (raw.includes('image') || raw.includes('photo') || raw.includes('picture')) return 'image';
  if (raw.includes('video') || raw.includes('stream')) return 'video';
  if (raw.includes('link') || raw.includes('file') || raw.includes('torrent') || raw.includes('magnet')) return 'file';
  const ext = extensionFromUrl(item?.url || item?.download_url || '');
  if (['mp3', 'm4a', 'aac', 'wav', 'ogg', 'opus', 'flac'].includes(ext)) return 'audio';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(ext)) return 'image';
  if (['mp4', 'webm', 'mov', 'm3u8'].includes(ext)) return 'video';
  return 'file';
}

function normalizeResult(response, entry, sourceUrl) {
  if (!response || response.status !== true) {
    throw new Error(response?.message || response?.error || 'Scrapr tidak menemukan hasil dari tautan ini.');
  }
  const result = response.result || response.data || {};
  const rawDownloads = Array.isArray(result.downloads)
    ? result.downloads
    : Array.isArray(result.formats)
      ? result.formats
      : result.url
        ? [result]
        : Array.isArray(result.items)
          ? result.items
          : [];

  const formats = rawDownloads.map((item, index) => {
    const url = item?.url || item?.download_url || item?.link || item?.src || '';
    const type = inferType(item, result.type);
    const ext = String(item?.format || item?.ext || extensionFromUrl(url) || (type === 'audio' ? 'mp3' : type === 'video' ? 'mp4' : 'file')).replace(/^\./, '');
    return {
      url,
      download_url: url,
      type,
      format: ext,
      ext,
      quality: item?.quality || item?.label || item?.resolution || item?.name || `Hasil ${index + 1}`,
      filesize: item?.filesize ?? item?.size,
      has_audio: item?.has_audio,
    };
  }).filter((item) => item.url);

  return {
    status: true,
    platform: entry.key,
    platform_name: entry.name,
    source_url: sourceUrl,
    title: result.title || result.name || entry.name,
    thumbnail: result.thumbnail || result.cover || result.image || '',
    author: result.author || result.artist || result.uploader || '',
    media_type: result.type || result.media_type || '',
    duration: result.duration || result.length || 0,
    formats,
    meta: {
      itemCount: result.itemCount,
      trackCount: result.trackCount,
      total: formats.length,
    },
  };
}

async function resolveMedia(rawUrl) {
  const sourceUrl = String(rawUrl || '').trim();
  const entry = detectPlatform(sourceUrl);
  if (!entry) throw new Error('URL tidak valid.');
  const methods = entry.methods.filter((method) => typeof method === 'function');
  if (!methods.length) throw new Error(`Scraper untuk ${entry.name} belum tersedia.`);

  const errors = [];
  for (const method of methods) {
    try {
      const response = await method(sourceUrl);
      if (response?.status === true) return normalizeResult(response, entry, sourceUrl);
      errors.push(response?.message || 'hasil kosong');
    } catch (error) {
      errors.push(error?.message || 'request gagal');
    }
  }
  const reason = errors.filter(Boolean).slice(-1)[0];
  throw new Error(reason || `Tidak dapat memproses tautan ${entry.name}.`);
}

module.exports = { PLATFORM_CATALOG, detectPlatform, normalizeResult, resolveMedia };
