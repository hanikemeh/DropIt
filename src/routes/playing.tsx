import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Share2, Users, Mic } from "lucide-react";
import { saveDrop } from "@/lib/storage";
import { shareDropCard, shareChallenge } from "@/lib/shareCard";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { Capacitor } from "@capacitor/core";

export const Route = createFileRoute("/playing")({
  component: PlayingScreen,
});

interface PlayerData {
  embedUrl: string;
  title: string;
  artist: string;
  timestamp: number;
  lyric: string;
  obscurityScore: number;
  obscurityLabel: string;
}

const OBSCURITY_COLORS: Record<string, { text: string; bg: string; border: string; glow: string }> = {
  Mainstream: { text: "#60a5fa", bg: "rgba(59,130,246,0.15)", border: "rgba(59,130,246,0.4)", glow: "rgba(59,130,246,0.4)" },
  "Deep Cut": { text: "#a78bfa", bg: "rgba(139,92,246,0.15)", border: "rgba(139,92,246,0.4)", glow: "rgba(139,92,246,0.4)" },
  Obscure: { text: "#f472b6", bg: "rgba(236,72,153,0.15)", border: "rgba(236,72,153,0.4)", glow: "rgba(236,72,153,0.4)" },
  Legendary: { text: "#fbbf24", bg: "rgba(245,158,11,0.15)", border: "rgba(245,158,11,0.4)", glow: "rgba(245,158,11,0.5)" },
};

// Reveal animation phases
type Phase = 0 | 1 | 2 | 3 | 4;

function ObscurityBadge({ label, score }: { label: string; score: number }) {
  const c = OBSCURITY_COLORS[label] ?? OBSCURITY_COLORS["Deep Cut"];
  const stars = label === "Legendary" ? "👑" : label === "Obscure" ? "🔥🔥" : label === "Deep Cut" ? "🔥" : "⭐";
  return (
    <div
      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold"
      style={{ color: c.text, background: c.bg, border: `1px solid ${c.border}` }}
    >
      <span>{stars}</span>
      <span>{label.toUpperCase()}</span>
      <span style={{ color: "rgba(255,255,255,0.4)" }}>·</span>
      <span>{score}/10</span>
    </div>
  );
}

function PlayingScreen() {
  const navigate = useNavigate();
  const [data, setData] = useState<PlayerData | null>(null);
  const [phase, setPhase] = useState<Phase>(0);
  const [sharing, setSharing] = useState(false);
  const [challenging, setChallenging] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("dropit-player");
    if (!raw) { navigate({ to: "/" }); return; }
    const parsed: PlayerData = JSON.parse(raw);
    setData(parsed);

    // Haptic feedback on drop
    if (Capacitor.isNativePlatform()) {
      Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
    }

    // Save to history
    saveDrop({
      lyric: parsed.lyric,
      title: parsed.title,
      artist: parsed.artist,
      obscurityScore: parsed.obscurityScore,
      obscurityLabel: parsed.obscurityLabel,
      embedUrl: parsed.embedUrl,
    });

    // Reveal sequence
    const timers = [
      setTimeout(() => setPhase(1), 100),   // flash
      setTimeout(() => setPhase(2), 600),   // title
      setTimeout(() => setPhase(3), 1100),  // details + badge
      setTimeout(() => setPhase(4), 1800),  // player + buttons
    ];
    return () => timers.forEach(clearTimeout);
  }, [navigate]);

  const goBack = () => {
    sessionStorage.removeItem("dropit-player");
    navigate({ to: "/" });
  };

  const handleShare = async () => {
    if (!data || sharing) return;
    setSharing(true);
    try {
      await shareDropCard({
        lyric: data.lyric,
        title: data.title,
        artist: data.artist,
        obscurityLabel: data.obscurityLabel,
        obscurityScore: data.obscurityScore,
      });
    } finally {
      setSharing(false);
    }
  };

  const handleChallenge = async () => {
    if (!data || challenging) return;
    setChallenging(true);
    try {
      await shareChallenge(data.lyric);
    } finally {
      setChallenging(false);
    }
  };

  if (!data) return null;

  const c = OBSCURITY_COLORS[data.obscurityLabel] ?? OBSCURITY_COLORS["Deep Cut"];

  return (
    <div
      className="min-h-screen bg-[#030308] text-white flex flex-col overflow-hidden relative"
      style={{ transition: "background 0.5s" }}
    >
      {/* Full screen flash on phase 1 */}
      <div
        className="absolute inset-0 pointer-events-none z-20 transition-opacity duration-300"
        style={{ background: c.glow, opacity: phase === 1 ? 0.6 : 0 }}
      />

      {/* Background glow */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-1000"
        style={{
          background: `radial-gradient(ellipse at 50% 30%, ${c.glow} 0%, transparent 60%)`,
          opacity: phase >= 2 ? 1 : 0,
        }}
      />

      {/* Header */}
      <div
        className="flex items-center gap-3 p-5 relative z-10 transition-all duration-500"
        style={{ opacity: phase >= 4 ? 1 : 0, transform: phase >= 4 ? "translateY(0)" : "translateY(-20px)" }}
      >
        <button onClick={goBack} className="p-2 rounded-full bg-white/10 active:scale-95 transition">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1" />
      </div>

      {/* Song reveal */}
      <div className="flex flex-col items-center px-8 pt-4 gap-4 relative z-10">
        {/* DROPPED badge */}
        <div
          className="transition-all duration-500"
          style={{
            opacity: phase >= 1 ? 1 : 0,
            transform: phase >= 1 ? "scale(1)" : "scale(0.5)",
          }}
        >
          <span
            className="text-xs font-black tracking-[0.3em] uppercase px-4 py-2 rounded-full"
            style={{ color: c.text, background: c.bg, border: `1px solid ${c.border}` }}
          >
            ⚡ DROPPED
          </span>
        </div>

        {/* Song title */}
        <div
          className="text-center transition-all duration-600"
          style={{
            opacity: phase >= 2 ? 1 : 0,
            transform: phase >= 2 ? "translateY(0)" : "translateY(40px)",
          }}
        >
          <h2
            className="text-4xl font-black leading-tight text-white"
            style={{ textShadow: phase >= 2 ? `0 0 40px ${c.glow}` : "none" }}
          >
            {data.title}
          </h2>
        </div>

        {/* Artist + badge */}
        <div
          className="flex flex-col items-center gap-3 transition-all duration-500"
          style={{
            opacity: phase >= 3 ? 1 : 0,
            transform: phase >= 3 ? "translateY(0)" : "translateY(20px)",
          }}
        >
          <p className="text-white/60 text-lg font-medium">{data.artist}</p>
          <ObscurityBadge label={data.obscurityLabel} score={data.obscurityScore} />
        </div>
      </div>

      {/* YouTube player */}
      <div
        className="flex-1 mx-4 my-4 rounded-3xl overflow-hidden relative z-10 transition-all duration-700 min-h-[220px]"
        style={{
          opacity: phase >= 4 ? 1 : 0,
          transform: phase >= 4 ? "translateY(0)" : "translateY(30px)",
          border: `1px solid ${c.border}`,
          boxShadow: phase >= 4 ? `0 0 40px ${c.glow}` : "none",
        }}
      >
        <iframe
          src={data.embedUrl}
          className="absolute inset-0 w-full h-full"
          allow="autoplay; encrypted-media"
          allowFullScreen
          title={data.title}
        />
      </div>

      {/* Lyric + buttons */}
      <div
        className="p-5 pb-6 space-y-3 relative z-10 transition-all duration-500"
        style={{
          opacity: phase >= 4 ? 1 : 0,
          transform: phase >= 4 ? "translateY(0)" : "translateY(20px)",
        }}
      >
        {/* Lyric card */}
        <div className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3">
          <p className="text-white/30 text-xs uppercase tracking-widest mb-1">You said</p>
          <p className="text-white font-medium italic">"{data.lyric}"</p>
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleShare}
            disabled={sharing}
            className="flex items-center justify-center gap-2 py-4 rounded-2xl font-bold bg-white/10 border border-white/15 active:scale-95 transition disabled:opacity-50"
          >
            <Share2 className="w-5 h-5" />
            {sharing ? "Sharing..." : "Share Drop"}
          </button>
          <button
            onClick={handleChallenge}
            disabled={challenging}
            className="flex items-center justify-center gap-2 py-4 rounded-2xl font-bold active:scale-95 transition disabled:opacity-50"
            style={{ background: `linear-gradient(135deg, ${c.glow}, rgba(99,102,241,0.4))`, border: `1px solid ${c.border}` }}
          >
            <Users className="w-5 h-5" />
            {challenging ? "Sharing..." : "Challenge"}
          </button>
        </div>

        {/* Drop another */}
        <button
          onClick={goBack}
          className="w-full py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 active:scale-95 transition"
          style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)", boxShadow: "0 10px 40px rgba(99,102,241,0.3)" }}
        >
          <Mic className="w-5 h-5" />
          Drop Another
        </button>
      </div>
    </div>
  );
}
