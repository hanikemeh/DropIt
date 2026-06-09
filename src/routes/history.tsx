import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Trash2, Music, Play } from "lucide-react";
import { getHistory, clearHistory, DropRecord } from "@/lib/storage";

export const Route = createFileRoute("/history")({
  component: HistoryScreen,
});

const OBSCURITY_COLORS: Record<string, string> = {
  Mainstream: "#60a5fa",
  "Deep Cut": "#a78bfa",
  Obscure: "#f472b6",
  Legendary: "#fbbf24",
};

function HistoryScreen() {
  const navigate = useNavigate();
  const [history, setHistory] = useState<DropRecord[]>(getHistory);

  const handleClear = () => {
    clearHistory();
    setHistory([]);
  };

  const replay = (record: DropRecord) => {
    sessionStorage.setItem("dropit-player", JSON.stringify({
      embedUrl: record.embedUrl,
      title: record.title,
      artist: record.artist,
      timestamp: 0,
      lyric: record.lyric,
      obscurityScore: record.obscurityScore,
      obscurityLabel: record.obscurityLabel,
    }));
    navigate({ to: "/playing" });
  };

  const timeAgo = (ts: number) => {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    const hrs = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (days > 0) return `${days}d ago`;
    if (hrs > 0) return `${hrs}h ago`;
    if (mins > 0) return `${mins}m ago`;
    return "just now";
  };

  return (
    <div className="min-h-screen bg-[#030308] text-white flex flex-col">
      <header className="flex items-center justify-between p-5">
        <div className="flex items-center gap-3">
          <Link to="/" className="p-2 rounded-full bg-white/10 active:scale-95 transition">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-xl font-black">Drop History</h1>
        </div>
        {history.length > 0 && (
          <button
            onClick={handleClear}
            className="p-2 rounded-full bg-white/10 text-white/50 active:scale-95 transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </header>

      <main className="flex-1 px-4 pb-8">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[60vh] gap-4 text-center">
            <Music className="w-12 h-12 text-white/20" />
            <p className="text-white/40 text-lg">No drops yet</p>
            <p className="text-white/25 text-sm">Say a lyric to drop your first song</p>
            <Link
              to="/"
              className="mt-4 px-8 py-3 rounded-full bg-indigo-600 font-bold active:scale-95 transition"
            >
              Start Dropping
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((record) => {
              const color = OBSCURITY_COLORS[record.obscurityLabel] ?? "#a78bfa";
              return (
                <div
                  key={record.id}
                  className="rounded-2xl bg-white/5 border border-white/10 p-4 flex items-center gap-4"
                >
                  <button
                    onClick={() => replay(record)}
                    className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 active:scale-95 transition"
                    style={{ background: `${color}22`, border: `1px solid ${color}44` }}
                  >
                    <Play className="w-5 h-5" style={{ color }} />
                  </button>

                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate">{record.title}</p>
                    <p className="text-white/50 text-sm truncate">{record.artist}</p>
                    <p className="text-white/30 text-xs italic truncate mt-1">"{record.lyric}"</p>
                  </div>

                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className="text-xs font-bold" style={{ color }}>
                      {record.obscurityLabel}
                    </span>
                    <span className="text-white/25 text-xs">{timeAgo(record.droppedAt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
