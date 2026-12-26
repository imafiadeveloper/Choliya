const DEFAULT_CONFIG = {
  old_url: "https://bgmixpower.vpspanel.space/connect",
  new_url: "https://venomkey.com/connect",
  updated_at: new Date().toISOString()
};

let memoryConfig = { ...DEFAULT_CONFIG };

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

function hasGistConfig() {
  return Boolean(process.env.GITHUB_GIST_ID && process.env.GITHUB_TOKEN);
}

async function loadConfig() {
  if (!hasGistConfig()) return memoryConfig;

  const gistId = process.env.GITHUB_GIST_ID;
  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "runtime-url-vercel"
    }
  });

  if (!res.ok) {
    throw new Error(`Gist GET failed: ${res.status}`);
  }

  const data = await res.json();
  const file = data?.files?.["config.json"];
  if (!file?.content) return memoryConfig;

  const parsed = JSON.parse(file.content);
  memoryConfig = {
    old_url: String(parsed.old_url || DEFAULT_CONFIG.old_url),
    new_url: String(parsed.new_url || DEFAULT_CONFIG.new_url),
    updated_at: String(parsed.updated_at || new Date().toISOString())
  };
  return memoryConfig;
}

async function saveConfig(nextConfig) {
  memoryConfig = nextConfig;
  if (!hasGistConfig()) {
    return { persisted: false, storage: "memory" };
  }

  const gistId = process.env.GITHUB_GIST_ID;
  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "runtime-url-vercel"
    },
    body: JSON.stringify({
      files: {
        "config.json": {
          content: JSON.stringify(nextConfig, null, 2)
        }
      }
    })
  });

  if (!res.ok) {
    throw new Error(`Gist PATCH failed: ${res.status}`);
  }

  return { persisted: true, storage: "github_gist" };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    if (req.method === "GET") {
      const cfg = await loadConfig();
      return res.status(200).json(cfg);
    }

    if (req.method === "POST") {
      const body = await readBody(req);
      const oldUrl = typeof body.old_url === "string" ? body.old_url.trim() : "";
      const newUrl = typeof body.new_url === "string" ? body.new_url.trim() : "";

      if (!oldUrl || !newUrl) {
        return res.status(400).json({ error: "old_url and new_url required" });
      }

      const nextConfig = {
        old_url: oldUrl,
        new_url: newUrl,
        updated_at: new Date().toISOString()
      };

      const saveMeta = await saveConfig(nextConfig);
      return res.status(200).json({
        success: true,
        ...nextConfig,
        config: nextConfig,
        ...saveMeta
      });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("api/config error:", err);
    return res.status(500).json({
      error: "Internal config error",
      detail: err instanceof Error ? err.message : String(err)
    });
  }
}
