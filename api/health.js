module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json({
    status: true,
    service: 'Asher-Save',
    endpoint: '/api/resolve',
    platforms: ['TikTok', 'Instagram', 'Facebook', 'X'],
  });
}