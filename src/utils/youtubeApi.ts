export interface YouTubeVideoItem {
  id: string;
  title: string;
  channel: string;
  duration: string;
  views: string;
  thumbnail: string;
}

export interface YouTubeSearchResponse {
  query: string;
  count: number;
  results: YouTubeVideoItem[];
}

export async function searchYouTubeMezmur(
  query: string,
  mode: 'aelafate' | 'raw' = 'aelafate',
  signal?: AbortSignal
): Promise<YouTubeSearchResponse> {
  const params = new URLSearchParams({ q: query, mode });
  const res = await fetch(`/api/youtube/search?${params.toString()}`, { signal });
  if (!res.ok) {
    throw new Error('YouTube server search failed');
  }
  return res.json();
}
