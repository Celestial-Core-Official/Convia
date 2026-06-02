import type { VercelRequest, VercelResponse } from "@vercel/node";

/* Server-side proxy for WhatExploitsAreOnline (WEAO).
 * Browsers can't set the required `User-Agent: WEAO-3PService` header (it's a
 * forbidden header) and would hit CORS, so the storefront calls this endpoint
 * and we fetch WEAO here. Responses are edge-cached to respect WEAO rate limits.
 *
 * Docs: https://docs.weao.xyz/ — this is the ONLY status data source. */

const WEAO_BASE = "https://weao.xyz/api";
const WEAO_UA = "WEAO-3PService";

async function weao(path: string) {
  const r = await fetch(`${WEAO_BASE}${path}`, {
    headers: { "User-Agent": WEAO_UA, Accept: "application/json" },
  });
  if (!r.ok) throw new Error(`WEAO ${path} responded ${r.status}`);
  return r.json();
}

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    const [current, future, past, exploits] = await Promise.all([
      weao("/versions/current").catch(() => null),
      weao("/versions/future").catch(() => null),
      weao("/versions/past").catch(() => null),
      weao("/status/exploits").catch(() => []),
    ]);

    if (!current && (!Array.isArray(exploits) || exploits.length === 0)) {
      return res.status(502).json({ error: "WEAO is unavailable right now." });
    }

    // Cache at the edge: serve fresh for 60s, then revalidate in the background.
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return res.status(200).json({
      versions: { current, future, past },
      exploits: Array.isArray(exploits) ? exploits : [],
      fetchedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    return res.status(502).json({ error: error?.message || "Failed to load WEAO status." });
  }
}
