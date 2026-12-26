module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  let config = {
    old_url: "https://bgmixpower.vpspanel.space/connect",
    new_url: "https://venomkey.com/connect"
  };

  if (req.method === 'GET') {
    return res.status(200).json(config);
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch (e) { body = {}; }
    }
    if (body && body.old_url && body.new_url) {
      config.old_url = body.old_url;
      config.new_url = body.new_url;
    }
    return res.status(200).json({ success: true, config });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
