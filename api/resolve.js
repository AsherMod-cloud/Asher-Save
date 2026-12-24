const { resolveMedia } = require('../Asher-Save.js');

module.exports = async function handler(req, res) {
  try {
    let url;
    if (req.method === 'POST') {
      let data = '';
      req.on('data', (chunk) => (data += chunk));
      await new Promise((r) => req.on('end', r));
      const body = JSON.parse(data);
      url = body.url;
    } else if (req.method === 'GET') {
      url = req.query?.url;
    }
    if (!url) {
      return res.status(400).json({
        status: false,
        error: 'URL wajib diisi. Tempelkan link dari TikTok, Instagram, Facebook, atau X.',
      });
    }
    if (url.length > 2048) {
      return res.status(400).json({ status: false, error: 'URL terlalu panjang.' });
    }
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return res.status(400).json({
        status: false,
        error: 'URL tidak valid. Pastikan dimulai dengan https://',
      });
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return res.status(400).json({ status: false, error: 'Hanya URL http/https yang didukung.' });
    }
    if (!parsed.hostname.includes('.')) {
      return res.status(400).json({ status: false, error: 'Domain URL tidak valid.' });
    }
    const result = await resolveMedia(parsed.toString());
    return res.status(200).json(result);
  } catch (err) {
    const status = err.statusCode || 502;
    return res.status(status).json({
      status: false,
      error: err.message || 'Gagal memproses media dari endpoint Asher-Save.',
    });
  }
}