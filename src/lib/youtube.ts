export async function searchYouTube(query: string): Promise<string | null> {
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY as string;
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=1&videoCategoryId=10&key=${apiKey}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const json = await res.json();
  return json.items?.[0]?.id?.videoId ?? null;
}

export function buildEmbedUrl(videoId: string, startSeconds: number): string {
  return `https://www.youtube.com/embed/${videoId}?start=${Math.max(0, startSeconds - 1)}&autoplay=1&rel=0&modestbranding=1`;
}
