// api/config.js — Vercel Serverless Function
// Uses Vercel KV (Redis) for persistent storage

import { kv } from '@vercel/kv';

const KEY = 'urlhook_config';

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    try {
      const config = await kv.get(KEY);
      if (!config) {
        // Default config
        const defaultConfig = {
          old_url: 'https://nayakmod.in/connect',
          new_url: 'https://venomkey.com/connect',
          updated_at: new Date().toISOString()
        };
        return res.status(200).json(defaultConfig);
      }
      return res.status(200).json(config);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const { old_url, new_url } = req.body;
      if (!old_url || !new_url) {
        return res.status(400).json({ error: 'old_url and new_url required' });
      }

      const config = {
        old_url,
        new_url,
        updated_at: new Date().toISOString()
      };

      await kv.set(KEY, config);
      return res.status(200).json({ success: true, config });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}