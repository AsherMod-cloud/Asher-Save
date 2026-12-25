
const { resolveMedia } = require('../scrapr-resolver');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST' && req.method !== 'GET') {
      return res.status(405).json({
        status: false,
        error: 'Method tidak diizinkan.'
      });
    }

    let url;

    if (req.method === 'POST') {
      const body = req.body;

      if (typeof body === 'string') {
        url = JSON.parse(body).url;
      } else {
        url = body?.url;
      }
    } else {
      url = req.query?.url;
    }

    if (typeof url !== 'string' || !url.trim()) {
      return res.status(400).json({
        status: false,
        error: 'URL wajib diisi.'
      });
    }

    url = url.trim();

    if (url.length > 2048) {
      return res.status(400).json({
        status: false,
        error: 'URL terlalu panjang.'
      });
    }

    let parsed;

    try {
      parsed = new URL(url);
    } catch {
      return res.status(400).json({
        status: false,
        error: 'URL tidak valid.'
      });
    }

    if (!['http:', 'https:'].includes(parsed.protocol) ||
        !parsed.hostname.includes('.')) {
      return res.status(400).json({
        status: false,
        error: 'URL tidak valid.'
      });
    }

    const result = await resolveMedia(parsed.toString());

    return res.status(200).json(result);

  } catch (err) {
    console.error('[Asher-Save API]', err);

    return res.status(err.statusCode || 502).json({
      status: false,
      error: err.message || 'Gagal memproses media.'
    });
  }
};
