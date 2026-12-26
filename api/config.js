// api/config.js — Simple OLD_URL / NEW_URL storage

let memoryStore = {
  old_url: "https://bgmixpower.vpspanel.space/connect",
  new_url: "https://venomkey.com/connect",
  updated_at: new Date().toISOString()
};

// Try Vercel KV if connected
let kv = null;
try {
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    const mod = await import('@vercel/kv');
    kv = mod.kv;
  }
} catch (e) {
  // KV not available — memory fallback
}

const KV_KEY = 'urlhook_config_v1';

async function getConfig() {
  if (kv) {
    try {
      const data = await kv.get(KV_KEY);
      if (data && data.old_url && data.new_url) return data;
    } catch (e) {}
  }
  return memoryStore;
}

async function saveConfig(config) {
  memoryStore = config;
  if (kv) {
    try {
      await kv.set(KV_KEY, config);
    } catch (e) {}
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  let body = {};
  if (req.method === 'POST') {
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    } catch (e) {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
  }

  if (req.method === 'GET') {
    try {
      const config = await getConfig();
      return res.status(200).json(config);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const old_url = body.old_url;
      const new_url = body.new_url;
      if (!old_url || !new_url) {
        return res.status(400).json({ error: 'old_url and new_url required' });
      }
      const config = {
        old_url,
        new_url,
        updated_at: new Date().toISOString()
      };
      await saveConfig(config);
      return res.status(200).json({ success: true, config });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
