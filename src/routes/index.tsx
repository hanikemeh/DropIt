import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback } from "react";
import { History } from "lucide-react";
import { createSpeechListener } from "@/lib/speech";
import { identifySong } from "@/lib/gemini";
import { searchYouTube, buildEmbedUrl } from "@/lib/youtube";

export const Route = createFileRoute("/")({
  component: ListenScreen,
});

type State = "idle" | "listening" | "thinking" | "error";

const MIN_WORDS = 3;
const WAVE_BARS = 24;

function wordCount(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

// Seeded heights so bars look consistent but varied
const BAR_HEIGHTS = Array.from({ length: WAVE_BARS }, (_, i) =>
  20 + Math.abs(Math.sin(i * 1.7 + 0.5) * 60)
);

function SoundWave({ active }: { active: boolean }) {
  return (
    <div className="flex items-center justify-center gap-[3px] h-16">
      {BAR_HEIGHTS.map((h, i) => (
        <div
          key={i}
          className="rounded-full transition-all"
          style={{
            width: 4,
            height: active ? `${h}px` : "6px",
            background: active
              ? `hsl(${220 + i * 3}, 80%, 65%)`
              : "rgba(255,255,255,0.15)",
            animationName: active ? "pulse" : "none",
            animationDuration: `${0.4 + (i % 5) * 0.12}s`,
            animationDelay: `${(i % 7) * 0.07}s`,
            animationTimingFunction: "ease-in-out",
            animationIterationCount: "infinite",
            animationDirection: "alternate",
            transition: "height 0.3s ease, background 0.3s ease",
          }}
        />
      ))}
    </div>
  );
}

function ListenScreen() {
  const navigate = useNavigate();
  const [state, setState] = useState<State>("idle");
  const [transcript, setTranscript] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [dots, setDots] = useState(".");
  const recognitionRef = useRef<any>(null);
  const queryingRef = useRef(false);
  const lastQueryRef = useRef("");

  // Animated dots for "thinking"
  useEffect(() => {
    if (state !== "thinking") return;
    const t = setInterval(() => setDots((d) => (d.length >= 3 ? "." : d + ".")), 400);
    return () => clearInterval(t);
  }, [state]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
  }, []);

  const startListening = useCallback(() => {
    queryingRef.current = false;
    lastQueryRef.current = "";
    setTranscript("");
    setState("listening");

    const rec = createSpeechListener(
      async (text, _isFinal) => {
        setTranscript(text);
        if (wordCount(text) < MIN_WORDS) return;
        if (queryingRef.current) return;
        if (text === lastQueryRef.current) return;

        queryingRef.current = true;
        lastQueryRef.current = text;
        setState("thinking");
        stopListening();

        try {
          const result = await identifySong(text);
          if (!result.found) {
            setErrorMsg(`Couldn't identify that lyric. Try something more specific.`);
            setState("error");
            queryingRef.current = false;
            return;
          }

          const videoId = await searchYouTube(result.youtubeQuery);
          if (!videoId) {
            setErrorMsg("Found the song but couldn't load it. Try another lyric.");
            setState("error");
            queryingRef.current = false;
            return;
          }

          const embedUrl = buildEmbedUrl(videoId, result.timestampSeconds);
          sessionStorage.setItem("dropit-player", JSON.stringify({
            embedUrl,
            title: result.title,
            artist: result.artist,
            timestamp: result.timestampSeconds,
            lyric: text,
            obscurityScore: result.obscurityScore,
            obscurityLabel: result.obscurityLabel,
          }));
          navigate({ to: "/playing" });
        } catch {
          setErrorMsg("Something went wrong. Try again.");
          setState("error");
          queryingRef.current = false;
        }
      },
      (err) => {
        setErrorMsg(err);
        setState("error");
      }
    );

    if (rec) {
      recognitionRef.current = rec;
      rec.start();
    }
  }, [navigate, stopListening]);

  useEffect(() => {
    startListening();
    return () => stopListening();
  }, []);

  const retry = () => {
    setErrorMsg("");
    startListening();
  };

  const glowColor =
    state === "thinking" ? "rgba(139,92,246,0.3)"
    : state === "listening" ? "rgba(99,102,241,0.2)"
    : state === "error" ? "rgba(239,68,68,0.2)"
    : "transparent";

  return (
    <div className="min-h-screen bg-[#030308] text-white flex flex-col relative overflow-hidden">
      {/* Background glow */}
      <div
        className="absolute inset-0 transition-all duration-1000 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at 50% 60%, ${glowColor} 0%, transparent 70%)` }}
      />

      {/* Header */}
      <header className="flex items-center justify-between p-5 relative z-10">
        <div>
          <h1 className="text-3xl font-black tracking-tight">
            Drop<span className="text-indigo-400">It</span>
          </h1>
          <p className="text-white/30 text-xs">say a lyric. the song drops.</p>
        </div>
        <Link to="/history" className="p-2 rounded-full bg-white/8 border border-white/10 hover:bg-white/15 transition">
          <History className="w-5 h-5 text-white/60" />
        </Link>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center px-8 gap-10 relative z-10">

        {/* Mic orb */}
        <div className="relative flex items-center justify-center">
          {state === "listening" && (
            <>
              <div className="absolute w-52 h-52 rounded-full border border-indigo-500/10 animate-ping" style={{ animationDuration: "2s" }} />
              <div className="absolute w-40 h-40 rounded-full border border-indigo-500/20 animate-pulse" />
            </>
          )}
          {state === "thinking" && (
            <div className="absolute w-44 h-44 rounded-full border-2 border-violet-500/40 animate-spin" style={{ animationDuration: "2s" }} />
          )}

          <button
            onClick={state === "error" || state === "idle" ? retry : undefined}
            className="w-32 h-32 rounded-full flex items-center justify-center relative transition-all duration-500 active:scale-95"
            style={{
              background:
                state === "thinking" ? "linear-gradient(135deg, #7c3aed, #4f46e5)"
                : state === "listening" ? "linear-gradient(135deg, #4f46e5, #3b82f6)"
                : state === "error" ? "linear-gradient(135deg, #dc2626, #b91c1c)"
                : "linear-gradient(135deg, #1e1b4b, #312e81)",
              boxShadow:
                state === "listening" ? "0 0 80px rgba(99,102,241,0.5), 0 0 20px rgba(99,102,241,0.3)"
                : state === "thinking" ? "0 0 80px rgba(124,58,237,0.6), 0 0 20px rgba(124,58,237,0.3)"
                : "0 0 30px rgba(0,0,0,0.5)",
            }}
          >
            {state === "thinking" ? (
              <svg className="w-12 h-12 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" />
                <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            ) : (
              <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm0 14a7 7 0 0 0 7-7h-2a5 5 0 0 1-10 0H5a7 7 0 0 0 7 7zm-1 3h2v3h-2v-3z" />
              </svg>
            )}
          </button>
        </div>

        {/* Sound wave */}
        <SoundWave active={state === "listening"} />

        {/* Status */}
        <div className="min-h-[100px] flex flex-col items-center justify-center gap-3 text-center w-full max-w-sm">
          {state === "idle" && (
            <p className="text-white/30 text-lg">Tap the mic to start</p>
          )}
          {state === "listening" && !transcript && (
            <p className="text-white/50 text-xl animate-pulse">Listening...</p>
          )}
          {state === "listening" && transcript && (
            <>
              <p className="text-white/40 text-sm uppercase tracking-widest">Heard</p>
              <p className="text-white text-2xl font-bold leading-tight">"{transcript}"</p>
            </>
          )}
          {state === "thinking" && (
            <>
              <p className="text-violet-300 text-xl font-bold">Dropping{dots}</p>
              {transcript && <p className="text-white/40 text-sm max-w-xs">"{transcript}"</p>}
            </>
          )}
          {state === "error" && (
            <>
              <p className="text-red-400 text-base">{errorMsg}</p>
              <button
                onClick={retry}
                className="mt-2 px-8 py-3 rounded-full bg-white/10 border border-white/20 text-white font-bold active:scale-95 transition"
              >
                Try Again
              </button>
            </>
          )}
        </div>
      </main>

      <p className="text-center text-white/15 text-xs pb-6 relative z-10">
        Works best with popular song lyrics · 3+ words
      </p>
    </div>
  );
}
