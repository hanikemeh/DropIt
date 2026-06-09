import { Share } from "@capacitor/share";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Capacitor } from "@capacitor/core";

const OBSCURITY_COLORS: Record<string, string> = {
  Mainstream: "#3b82f6",
  "Deep Cut": "#8b5cf6",
  Obscure: "#ec4899",
  Legendary: "#f59e0b",
};

export async function shareDropCard(params: {
  lyric: string;
  title: string;
  artist: string;
  obscurityLabel: string;
  obscurityScore: number;
}) {
  const { lyric, title, artist, obscurityLabel, obscurityScore } = params;
  const color = OBSCURITY_COLORS[obscurityLabel] ?? "#6366f1";

  const W = 1080;
  const H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#000000");
  bg.addColorStop(0.5, "#0d0d1a");
  bg.addColorStop(1, "#000000");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Center glow
  const glow = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 500);
  glow.addColorStop(0, `${color}22`);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Top label
  ctx.fillStyle = color;
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("🎵 DROPPED ON", W / 2, 120);

  // DropIt logo
  ctx.fillStyle = "#ffffff";
  ctx.font = "black 96px sans-serif";
  ctx.fillText("DropIt", W / 2, 230);

  // Divider
  ctx.strokeStyle = `${color}66`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 270);
  ctx.lineTo(W - 120, 270);
  ctx.stroke();

  // Lyric section
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.font = "italic 34px sans-serif";
  ctx.fillText("I said...", W / 2, 340);

  // Wrap lyric text
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 58px sans-serif`;
  const maxW = W - 160;
  const words = lyric.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(`"${test}"`).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const LINE_H = 72;
  const startY = lines.length === 1 ? 450 : 420;
  lines.forEach((l, i) => {
    ctx.fillText(`${i === 0 ? '"' : ""}${l}${i === lines.length - 1 ? '"' : ""}`, W / 2, startY + i * LINE_H);
  });

  const afterLyric = startY + lines.length * LINE_H + 40;

  // Arrow
  ctx.fillStyle = color;
  ctx.font = "bold 52px sans-serif";
  ctx.fillText("↓", W / 2, afterLyric + 30);

  // Song title
  ctx.fillStyle = "#ffffff";
  ctx.font = `black 72px sans-serif`;
  ctx.fillText(title, W / 2, afterLyric + 120);

  // Artist
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = "48px sans-serif";
  ctx.fillText(artist, W / 2, afterLyric + 185);

  // Obscurity badge
  const badgeY = afterLyric + 255;
  const badgeLabel = `${obscurityLabel.toUpperCase()} · ${obscurityScore}/10`;
  const badgeW = ctx.measureText(badgeLabel).width + 60;
  ctx.fillStyle = `${color}33`;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  roundRect(ctx, W / 2 - badgeW / 2, badgeY - 36, badgeW, 52, 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = "bold 32px sans-serif";
  ctx.fillText(badgeLabel, W / 2, badgeY + 4);

  // Bottom branding
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.font = "28px sans-serif";
  ctx.fillText("Say a lyric. The song drops. — dropit.app", W / 2, H - 50);

  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);

  if (Capacitor.isNativePlatform()) {
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
    const { uri } = await Filesystem.writeFile({
      path: `dropit-${Date.now()}.jpg`,
      data: base64,
      directory: Directory.Cache,
    });
    await Share.share({
      title: `I dropped ${title} on DropIt 🎵`,
      text: `I said "${lyric}" and DropIt found it instantly 🔥`,
      files: [uri],
      dialogTitle: "Share your drop",
    });
  } else {
    await Share.share({
      title: `I dropped ${title} on DropIt 🎵`,
      text: `I said "${lyric}" and DropIt instantly found "${title}" by ${artist} 🔥\n\nSay a lyric. The song drops.`,
      dialogTitle: "Share your drop",
    });
  }
}

export async function shareChallenge(lyric: string) {
  await Share.share({
    title: "Lyric Challenge 🎵",
    text: `🎵 Lyric Challenge!\n\nCan you drop this song?\n\nSay this lyric on DropIt:\n"${lyric}"\n\n😈 Bet you can't find it.\n\nDownload DropIt 👉 dropit.app`,
    dialogTitle: "Challenge a friend",
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
