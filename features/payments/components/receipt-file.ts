import { KASH_MARK_PATHS } from "@/components/ui/kash-mark";

// A shareable receipt drawn on a canvas: always the light Kash ticket, whatever the app theme.
// Canvas can't read Tailwind classes, so the brand colours live here.
const INK = {
  page: "#eef3ef",
  card: "#ffffff",
  heroTop: "#144232",
  heroBottom: "#0a261d",
  heroText: "#f4faf6",
  heroMuted: "#a6c4b6",
  gold: "#ffc42e",
  text: "#0f1a15",
  muted: "#5b6d63",
  line: "#d5e2d8",
  tokenBg: "#fdf3d0",
  tokenText: "#7a5806",
} as const;

const STATUS = {
  success: { label: "Completed", fill: "#16a34a" },
  pending: { label: "Pending", fill: "#d97706" },
  failed: { label: "Failed", fill: "#dc2626" },
} as const;

export type ReceiptData = {
  title: string;
  detail: string;
  amount: string;
  status: keyof typeof STATUS;
  rows: [string, string][];
  highlights: [string, string][];
  reference: string;
};

const WIDTH = 360;
const SCALE = 3;
const PAD = 20;
const ROW = 30;

function font(weight: number, size: number) {
  const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  return `${weight} ${size}px ${family}`;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawReceipt(data: ReceiptData): HTMLCanvasElement {
  const heroHeight = 176;
  const bodyHeight = 24 + data.highlights.length * 66 + (data.rows.length + 1) * ROW + 24 + 56;
  const cardHeight = heroHeight + bodyHeight;
  const height = cardHeight + PAD * 2;

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't draw the receipt.");
  ctx.scale(SCALE, SCALE);

  ctx.fillStyle = INK.page;
  ctx.fillRect(0, 0, WIDTH, height);

  const x = PAD;
  const width = WIDTH - PAD * 2;

  // the card, clipped so the green top keeps the rounded corners
  ctx.save();
  roundedRect(ctx, x, PAD, width, cardHeight, 22);
  ctx.clip();
  ctx.fillStyle = INK.card;
  ctx.fillRect(x, PAD, width, cardHeight);
  const hero = ctx.createLinearGradient(x, PAD, x + width, PAD + heroHeight);
  hero.addColorStop(0, INK.heroTop);
  hero.addColorStop(1, INK.heroBottom);
  ctx.fillStyle = hero;
  ctx.fillRect(x, PAD, width, heroHeight);

  // the mark, large and faint, as on the card
  ctx.save();
  ctx.globalAlpha = 0.045;
  ctx.translate(x + width - 130, PAD - 30);
  ctx.scale(2.6, 2.6);
  ctx.fillStyle = INK.heroText;
  for (const d of KASH_MARK_PATHS) ctx.fill(new Path2D(d));
  ctx.restore();
  ctx.restore();

  // header: mark, label, status
  ctx.save();
  ctx.translate(x + 20, PAD + 20);
  ctx.scale(16 / 64, 16 / 64);
  ctx.fillStyle = INK.gold;
  for (const d of KASH_MARK_PATHS) ctx.fill(new Path2D(d));
  ctx.restore();
  ctx.fillStyle = INK.heroMuted;
  ctx.font = font(500, 12);
  ctx.textBaseline = "middle";
  ctx.fillText("Kash receipt", x + 42, PAD + 28);

  const status = STATUS[data.status];
  ctx.font = font(600, 11);
  const pillWidth = ctx.measureText(status.label).width + 20;
  ctx.fillStyle = status.fill;
  roundedRect(ctx, x + width - 20 - pillWidth, PAD + 18, pillWidth, 20, 10);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(status.label, x + width - 10 - pillWidth, PAD + 28.5);

  ctx.fillStyle = INK.heroText;
  ctx.font = font(600, 15);
  ctx.fillText(data.title, x + 20, PAD + 72, width - 40);
  ctx.fillStyle = INK.heroMuted;
  ctx.font = font(400, 12);
  ctx.fillText(data.detail, x + 20, PAD + 92, width - 40);
  ctx.fillStyle = INK.heroText;
  ctx.font = font(300, 36);
  ctx.fillText(data.amount, x + 20, PAD + 138, width - 40);

  // tear line with two bites out of the edges
  const tear = PAD + heroHeight;
  ctx.fillStyle = INK.page;
  for (const cx of [x, x + width]) {
    ctx.beginPath();
    ctx.arc(cx, tear, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = INK.line;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x + 20, tear);
  ctx.lineTo(x + width - 20, tear);
  ctx.stroke();
  ctx.setLineDash([]);

  let y = tear + 24;
  for (const [label, value] of data.highlights) {
    ctx.fillStyle = INK.tokenBg;
    roundedRect(ctx, x + 16, y, width - 32, 56, 12);
    ctx.fill();
    ctx.fillStyle = INK.tokenText;
    ctx.font = font(500, 11);
    ctx.fillText(label, x + 28, y + 18);
    ctx.fillStyle = INK.text;
    ctx.font = font(600, 15);
    ctx.fillText(value, x + 28, y + 38, width - 56);
    y += 66;
  }

  ctx.textBaseline = "middle";
  for (const [label, value] of [...data.rows, ["Reference", data.reference] as [string, string]]) {
    ctx.fillStyle = INK.muted;
    ctx.font = font(400, 13);
    ctx.textAlign = "left";
    ctx.fillText(label, x + 20, y + ROW / 2);
    ctx.fillStyle = INK.text;
    ctx.font = font(500, 13);
    ctx.textAlign = "right";
    ctx.fillText(value, x + width - 20, y + ROW / 2, width - 150);
    y += ROW;
  }

  ctx.textAlign = "center";
  y += 24;
  ctx.strokeStyle = INK.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 20, y - 12);
  ctx.lineTo(x + width - 20, y - 12);
  ctx.stroke();
  ctx.fillStyle = INK.text;
  ctx.font = font(600, 13);
  ctx.fillText("Kash Wallet", x + width / 2, y + 8);
  ctx.fillStyle = INK.muted;
  ctx.font = font(400, 11);
  ctx.fillText("Keep this receipt for your records.", x + width / 2, y + 26);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Couldn't make the receipt."))),
      type,
      quality
    )
  );
}

export function receiptPng(canvas: HTMLCanvasElement) {
  return toBlob(canvas, "image/png");
}

// a one-page PDF around a JPEG of the receipt; PDF readers decode JPEG natively, so no library is needed
export async function receiptPdf(canvas: HTMLCanvasElement) {
  const jpeg = new Uint8Array(await (await toBlob(canvas, "image/jpeg", 0.92)).arrayBuffer());
  const pageWidth = 360;
  const pageHeight = Math.round((canvas.height / canvas.width) * pageWidth);
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (body: string) => {
    offsets.push(length);
    push(`${offsets.length} 0 obj\n${body}\nendobj\n`);
  };

  push("%PDF-1.4\n");
  object("<< /Type /Catalog /Pages 2 0 R >>");
  object("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`
  );
  offsets.push(length);
  push(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`
  );
  push(jpeg);
  push("\nendstream\nendobj\n");
  const draw = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`;
  object(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);

  const xref = length;
  push(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
  for (const offset of offsets) push(`${String(offset).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

// the phone's share sheet with the file attached; a download where files can't be shared
export async function shareFile(blob: Blob, name: string, title: string) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return "shared" as const;
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError")
        return "cancelled" as const;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
  return "downloaded" as const;
}
