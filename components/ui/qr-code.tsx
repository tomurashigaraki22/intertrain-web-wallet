import qrcode from "qrcode-generator";
import { useMemo } from "react";
import { KashMark } from "@/components/ui/kash-mark";
import { cn } from "@/lib/utils";

type Matrix = { size: number; isDark: (row: number, col: number) => boolean };

// high error correction leaves room for round dots and the Kash mark in the middle
function qrMatrix(text: string): Matrix {
  const code = qrcode(0, "H");
  code.addData(text);
  code.make();
  return { size: code.getModuleCount(), isDark: (row, col) => code.isDark(row, col) };
}

const inFinder = (row: number, col: number, size: number) =>
  (row < 7 && col < 7) || (row < 7 && col >= size - 7) || (row >= size - 7 && col < 7);

// the three corner squares, drawn as a rounded ring around a rounded centre
function Finder({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect
        x={x + 0.5}
        y={y + 0.5}
        width={6}
        height={6}
        rx={1.9}
        fill="none"
        strokeWidth={1}
        stroke="currentColor"
      />
      <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.9} fill="currentColor" />
    </g>
  );
}

function StyledCode({ matrix }: { matrix: Matrix }) {
  const { size, isDark } = matrix;
  const dots: { row: number; col: number }[] = [];
  for (let row = 0; row < size; row++)
    for (let col = 0; col < size; col++)
      if (isDark(row, col) && !inFinder(row, col, size)) dots.push({ row, col });
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="size-full text-black" aria-hidden>
      {dots.map(({ row, col }) => (
        <circle key={`${row}-${col}`} cx={col + 0.5} cy={row + 0.5} r={0.42} fill="currentColor" />
      ))}
      <Finder x={0} y={0} />
      <Finder x={size - 7} y={0} />
      <Finder x={0} y={size - 7} />
    </svg>
  );
}

export function QrCode({
  value,
  label,
  size = "md",
  className,
}: {
  value: string;
  label: string;
  size?: "md" | "lg";
  className?: string;
}) {
  const matrix = useMemo(() => qrMatrix(value), [value]);
  const isLarge = size === "lg";
  const tile = (
    <div
      className={cn(
        "relative rounded-card bg-white shadow-raised",
        isLarge ? "p-5" : "p-3.5",
        !isLarge && className
      )}
    >
      <div role="img" aria-label={label} className={isLarge ? "size-60 md:size-88" : "size-48"}>
        <StyledCode matrix={matrix} />
      </div>
      <span
        className={cn(
          "absolute inset-0 m-auto grid place-items-center rounded-control bg-brand-solid text-brand-on-solid ring-4 ring-white",
          isLarge ? "size-14" : "size-11"
        )}
      >
        <KashMark className={isLarge ? "size-9" : "size-7"} />
      </span>
    </div>
  );
  if (!isLarge) return tile;
  return (
    <div className={cn("rounded-dialog bg-brand-solid p-3 shadow-raised", className)}>{tile}</div>
  );
}
