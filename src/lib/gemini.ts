export interface SongMatch {
  found: true;
  title: string;
  artist: string;
  youtubeQuery: string;
  timestampSeconds: number;
  obscurityScore: number; // 1-10
  obscurityLabel: string; // "Mainstream" | "Deep Cut" | "Obscure" | "Legendary"
}

export interface SongNotFound {
  found: false;
}

export type GeminiResult = SongMatch | SongNotFound;

const SYSTEM_PROMPT = `You are a music expert with encyclopedic knowledge of songs and their lyrics with precise timestamps.
When given a lyric fragment, identify the song and the EXACT timestamp in seconds where those words are sung.
Also rate the lyric's obscurity on a scale of 1-10 (1=everyone knows it, 10=only superfans know it).
Map obscurity to a label: 1-3="Mainstream", 4-5="Deep Cut", 6-8="Obscure", 9-10="Legendary".
Respond ONLY with valid JSON, no markdown, no explanation.
If found: {"found":true,"title":"...","artist":"...","youtubeQuery":"song title artist official audio","timestampSeconds":0,"obscurityScore":5,"obscurityLabel":"Deep Cut"}
If not found: {"found":false}
Be very precise with timestamps — users will hear exactly that moment in the song.`;

export async function identifySong(lyric: string): Promise<GeminiResult> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: `Lyric: "${lyric}"` }] }],
        generationConfig: { maxOutputTokens: 200, temperature: 0.1 },
      }),
    }
  );

  if (!res.ok) throw new Error(`Gemini error ${res.status}`);
  const json = await res.json();
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

  try {
    const cleaned = text.replace(/```json\n?|\n?```/g, "").trim();
    return JSON.parse(cleaned) as GeminiResult;
  } catch {
    return { found: false };
  }
}
