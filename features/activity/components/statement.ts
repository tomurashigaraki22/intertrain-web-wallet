import { KASH_MARK_PATHS } from "@/components/ui/kash-mark";
import type { Activity } from "../api/schema";

// A statement printed on A4: canvas can't read Tailwind classes, so the brand colours live here.
const INK = {
  page: "#ffffff",
  hero: "#36454f",
  heroMuted: "#adb6bd",
  heroText: "#f6f7f8",
  accent: "#ffee8c",
  text: "#111518",
  muted: "#5f6569",
  line: "#d8dcdf",
  band: "#f3f4f5",
  gain: "#15803d",
  pending: "#b45309",
  failed: "#b91c1c",
} as const;

const PAGE = { width: 595, height: 842 };
const SCALE = 2;
const MARGIN = 40;
const ROW = 30;
const FIRST_PAGE_ROWS = 15;
const PAGE_ROWS = 22;

export type StatementMeta = {
  name: string;
  username: string;
  period: string;
};

const dateFormat = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Lagos",
});
const timeFormat = new Intl.DateTimeFormat("en-NG", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});

function naira(kobo: bigint) {
  const whole = kobo / 100n;
  return `₦${whole.toLocaleString("en-NG")}.${String(kobo % 100n).padStart(2, "0")}`;
}

function signed(item: Activity) {
  const sign = item.direction === "in" ? "+" : item.direction === "out" ? "−" : "";
  return `${sign}${naira(item.kobo)}`;
}

const STATUS_LABEL: Record<Activity["status"], string> = {
  success: "Completed",
  pending: "Pending",
  failed: "Failed",
  canceled: "Canceled",
};

function font(weight: number, size: number) {
  const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  return `${weight} ${size}px ${family}`;
}

function newPage() {
  const canvas = document.createElement("canvas");
  canvas.width = PAGE.width * SCALE;
  canvas.height = PAGE.height * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't draw the statement.");
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = INK.page;
  ctx.fillRect(0, 0, PAGE.width, PAGE.height);
  ctx.textBaseline = "middle";
  return { canvas, ctx };
}

function mark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 64, size / 64);
  ctx.fillStyle = color;
  for (const d of KASH_MARK_PATHS) ctx.fill(new Path2D(d));
  ctx.restore();
}

function totals(items: Activity[]) {
  let moneyIn = 0n;
  let moneyOut = 0n;
  for (const item of items) {
    if (item.status === "failed" || item.status === "canceled") continue;
    if (item.direction === "in") moneyIn += item.kobo;
    if (item.direction === "out") moneyOut += item.kobo;
  }
  return { moneyIn, moneyOut };
}

// splits the rows across pages: the first page carries the header and summary, so it fits fewer
function paginate(items: Activity[]) {
  const pages: Activity[][] = [items.slice(0, FIRST_PAGE_ROWS)];
  for (let start = FIRST_PAGE_ROWS; start < items.length; start += PAGE_ROWS) {
    pages.push(items.slice(start, start + PAGE_ROWS));
  }
  return pages;
}

export function drawStatement(items: Activity[], meta: StatementMeta): HTMLCanvasElement[] {
  const pages = paginate(items);
  const width = PAGE.width - MARGIN * 2;

  return pages.map((rows, pageIndex) => {
    const { canvas, ctx } = newPage();
    let y = MARGIN;

    if (pageIndex === 0) {
      // green header band with the mark, as on the card and the receipt
      ctx.fillStyle = INK.hero;
      ctx.beginPath();
      ctx.roundRect(MARGIN, y, width, 108, 16);
      ctx.fill();
      ctx.save();
      ctx.globalAlpha = 0.06;
      mark(ctx, MARGIN + width - 150, y - 20, 170, INK.heroText);
      ctx.restore();
      mark(ctx, MARGIN + 20, y + 20, 22, INK.accent);
      ctx.fillStyle = INK.heroText;
      ctx.font = font(600, 14);
      ctx.fillText("Kash Wallet", MARGIN + 50, y + 31);
      ctx.font = font(600, 20);
      ctx.fillText("Account statement", MARGIN + 20, y + 66);
      ctx.fillStyle = INK.heroMuted;
      ctx.font = font(400, 11);
      ctx.fillText(`${meta.name} · @${meta.username}`, MARGIN + 20, y + 89);
      ctx.textAlign = "right";
      ctx.fillText(meta.period, MARGIN + width - 20, y + 31);
      ctx.fillText(`Generated ${dateFormat.format(new Date())}`, MARGIN + width - 20, y + 89);
      ctx.textAlign = "left";
      y += 128;

      const { moneyIn, moneyOut } = totals(items);
      const net = moneyIn - moneyOut;
      const boxes: [string, string, string][] = [
        ["Money in", naira(moneyIn), INK.gain],
        ["Money out", naira(moneyOut), INK.text],
        ["Net", `${net < 0n ? "−" : "+"}${naira(net < 0n ? -net : net)}`, INK.text],
      ];
      const boxWidth = (width - 16) / 3;
      for (const [index, [label, value, color]] of boxes.entries()) {
        const x = MARGIN + index * (boxWidth + 8);
        ctx.fillStyle = INK.band;
        ctx.beginPath();
        ctx.roundRect(x, y, boxWidth, 56, 12);
        ctx.fill();
        ctx.fillStyle = INK.muted;
        ctx.font = font(500, 10);
        ctx.fillText(label, x + 14, y + 18);
        ctx.fillStyle = color;
        ctx.font = font(600, 15);
        ctx.fillText(value, x + 14, y + 38, boxWidth - 28);
      }
      y += 76;
      ctx.fillStyle = INK.muted;
      ctx.font = font(400, 10);
      ctx.fillText(
        `${items.length} ${items.length === 1 ? "transaction" : "transactions"}. Failed and canceled payments are listed but not counted in totals.`,
        MARGIN,
        y
      );
      y += 22;
    }

    // column headings
    const columns = {
      date: MARGIN,
      description: MARGIN + 92,
      status: MARGIN + width - 170,
      amount: MARGIN + width,
    };
    ctx.fillStyle = INK.band;
    ctx.fillRect(MARGIN, y, width, 26);
    ctx.fillStyle = INK.muted;
    ctx.font = font(600, 9.5);
    ctx.fillText("DATE", columns.date + 10, y + 13);
    ctx.fillText("DESCRIPTION", columns.description, y + 13);
    ctx.fillText("STATUS", columns.status, y + 13);
    ctx.textAlign = "right";
    ctx.fillText("AMOUNT", columns.amount - 10, y + 13);
    ctx.textAlign = "left";
    y += 26;

    if (rows.length === 0) {
      ctx.fillStyle = INK.muted;
      ctx.font = font(400, 11);
      ctx.fillText("No transactions in this period.", MARGIN + 10, y + 24);
    }

    for (const item of rows) {
      const at = new Date(item.at);
      ctx.fillStyle = INK.text;
      ctx.font = font(500, 10);
      ctx.fillText(dateFormat.format(at), columns.date + 10, y + 11);
      ctx.fillStyle = INK.muted;
      ctx.font = font(400, 9);
      ctx.fillText(timeFormat.format(at), columns.date + 10, y + 22);

      ctx.fillStyle = INK.text;
      ctx.font = font(500, 10.5);
      ctx.fillText(
        item.title,
        columns.description,
        y + 11,
        columns.status - columns.description - 12
      );
      ctx.fillStyle = INK.muted;
      ctx.font = font(400, 9);
      ctx.fillText(
        item.detail,
        columns.description,
        y + 22,
        columns.status - columns.description - 12
      );

      ctx.fillStyle =
        item.status === "failed" ? INK.failed : item.status === "pending" ? INK.pending : INK.muted;
      ctx.font = font(500, 9.5);
      ctx.fillText(STATUS_LABEL[item.status], columns.status, y + 16);

      ctx.textAlign = "right";
      ctx.fillStyle =
        item.status === "failed" || item.status === "canceled"
          ? INK.muted
          : item.direction === "in"
            ? INK.gain
            : INK.text;
      ctx.font = font(600, 10.5);
      ctx.fillText(signed(item), columns.amount - 10, y + 16);
      ctx.textAlign = "left";

      y += ROW;
      ctx.strokeStyle = INK.line;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(MARGIN, y);
      ctx.lineTo(MARGIN + width, y);
      ctx.stroke();
    }

    // footer on every page
    const footerY = PAGE.height - MARGIN + 10;
    ctx.fillStyle = INK.muted;
    ctx.font = font(400, 9);
    ctx.fillText("Kash Wallet · Keep this statement for your records.", MARGIN, footerY);
    ctx.textAlign = "right";
    ctx.fillText(`Page ${pageIndex + 1} of ${pages.length}`, MARGIN + width, footerY);
    ctx.textAlign = "left";
    return canvas;
  });
}

// a spreadsheet anyone can open in Excel, Numbers or Google Sheets
export function statementCsv(items: Activity[]) {
  const escape = (value: string) =>
    /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  const header = [
    "Date",
    "Time",
    "Description",
    "Details",
    "Type",
    "Status",
    "Direction",
    "Amount (NGN)",
    "Reference",
  ];
  const rows = items.map((item) => {
    const at = new Date(item.at);
    const amount = `${item.direction === "out" ? "-" : ""}${(Number(item.kobo) / 100).toFixed(2)}`;
    return [
      dateFormat.format(at),
      timeFormat.format(at),
      item.title,
      item.detail,
      item.kind.replace(/_/g, " "),
      STATUS_LABEL[item.status],
      item.direction,
      amount,
      item.id,
    ];
  });
  return [header, ...rows].map((row) => row.map(escape).join(",")).join("\n");
}
