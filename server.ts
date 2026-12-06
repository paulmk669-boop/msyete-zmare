import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface YouTubeSearchResult {
  id: string;
  title: string;
  channel: string;
  duration: string;
  views: string;
  thumbnail: string;
}

interface CacheEntry {
  timestamp: number;
  results: YouTubeSearchResult[];
}

const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes
const searchCache = new Map<string, CacheEntry>();

function parseYtInitialData(html: string): YouTubeSearchResult[] {
  const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
  if (!match?.[1]) return [];

  try {
    const data = JSON.parse(match[1]);
    const contents =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents ?? [];

    const results: YouTubeSearchResult[] = [];
    const seenIds = new Set<string>();

    for (const section of contents) {
      const items = section?.itemSectionRenderer?.contents ?? [];
      for (const item of items) {
        const video = item?.videoRenderer;
        if (!video?.videoId || seenIds.has(video.videoId)) continue;
        seenIds.add(video.videoId);

        const title =
          video.title?.runs?.map((r: { text?: string }) => r.text ?? '').join('') ||
          'የኦርቶዶክስ መዝሙር';
        const channel = video.ownerText?.runs?.[0]?.text || 'አእላፋት ዝማሬ';
        const duration = video.lengthText?.simpleText || '';
        const views = video.viewCountText?.simpleText || '';
        const thumbnail =
          video.thumbnail?.thumbnails?.[video.thumbnail.thumbnails.length - 1]?.url ||
          `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`;

        results.push({
          id: String(video.videoId),
          title,
          channel,
          duration,
          views,
          thumbnail,
        });

        if (results.length >= 8) {
          return results;
        }
      }
    }

    return results;
  } catch {
    return [];
  }
}

async function queryYouTubeServer(query: string): Promise<YouTubeSearchResult[]> {
  const normalized = query.trim();
  if (!normalized) return [];

  const cached = searchCache.get(normalized);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.results;
  }

  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(normalized)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'am,en-US;q=0.9,en;q=0.8',
      },
    });

    if (!res.ok) {
      return [];
    }

    const html = await res.text();
    const results = parseYtInitialData(html);
    if (results.length > 0) {
      searchCache.set(normalized, { timestamp: Date.now(), results });
    }
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.use('/api', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'misete-zimare-media-server' });
  });

  app.get('/api/youtube/search', async (req, res) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!rawQ || rawQ.length > 160) {
      res.status(400).json({ error: 'Valid search query is required (1-160 chars).' });
      return;
    }

    const mode = typeof req.query.mode === 'string' ? req.query.mode : 'aelafate';
    const primaryQuery =
      mode === 'raw' ? rawQ : `${rawQ} አእላፋት ዝማሬ መዝሙር`;

    let results = await queryYouTubeServer(primaryQuery);

    // Fallback broader Orthodox mezmur query if Aelafate-specific query returned empty
    if (results.length === 0 && mode !== 'raw') {
      results = await queryYouTubeServer(`${rawQ} የኦርቶዶክስ መዝሙር`);
    }

    res.json({
      query: primaryQuery,
      count: results.length,
      results,
    });
  });

  // Serve Vite dev middlewares in development, or built dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    const publicDir = path.join(__dirname, 'public');

    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.use(express.static(publicDir));

    app.get('*', (req, res) => {
      if (
        req.path.startsWith('/assets/') ||
        req.path.startsWith('/api/') ||
        /\.[a-z0-9]{2,6}$/i.test(req.path)
      ) {
        res.status(404).end('Not Found');
        return;
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Misete Zimare Media Studio listening on http://localhost:${port}`);
  });
}

startServer();
