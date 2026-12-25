const { PLATFORM_CATALOG } = require('../scrapr-resolver');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json({
    status: true,
    service: 'Asher-Save',
    endpoint: '/api/resolve',
    platforms: PLATFORM_CATALOG.map((entry) => entry.name),
  });
}
