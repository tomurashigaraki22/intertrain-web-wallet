import { useId, type ComponentProps } from "react";

// traced from public/logo.png; brand artwork keeps its own colours in both themes
const MARK = {
  viewBox: "0 0 321 295",
  dot: { cx: 40.5, cy: 40.5, r: 40.5 },
  stem: "M150.5 253.5V60",
  stemWidth: 81,
  front: "M110 192V65A64 64 0 0 1 174 1H279.5A40.5 40.5 0 0 1 279.5 82H191C160 92 122 130 110 192Z",
} as const;

function MarkGradients({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient
        id={`${id}-stem`}
        x1="0"
        y1="86"
        x2="0"
        y2="253.5"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0" stopColor="#B8890F" />
        <stop offset="0.63" stopColor="#EDC64A" />
        <stop offset="1" stopColor="#F1CC55" />
      </linearGradient>
      <linearGradient
        id={`${id}-front`}
        x1="110"
        y1="0"
        x2="321"
        y2="0"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0" stopColor="#F4D25C" />
        <stop offset="1" stopColor="#EEB418" />
      </linearGradient>
    </defs>
  );
}

export const DOT_FILL = "#EAB31B";

export function LogoMark({ title, ...props }: ComponentProps<"svg"> & { title?: string }) {
  const id = useId();
  return (
    <svg
      viewBox={MARK.viewBox}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      {...props}
    >
      {title && <title>{title}</title>}
      <MarkGradients id={id} />
      <circle {...MARK.dot} fill={DOT_FILL} />
      <path
        d={MARK.stem}
        fill="none"
        stroke={`url(#${id}-stem)`}
        strokeWidth={MARK.stemWidth}
        strokeLinecap="round"
      />
      <path d={MARK.front} fill={`url(#${id}-front)`} />
    </svg>
  );
}

type LayerProps = { className?: string };

export function MarkStem({ className }: LayerProps) {
  const id = useId();
  return (
    <svg viewBox={MARK.viewBox} aria-hidden className={className}>
      <MarkGradients id={id} />
      <path
        d={MARK.stem}
        fill="none"
        stroke={`url(#${id}-stem)`}
        strokeWidth={MARK.stemWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MarkFront({ className }: LayerProps) {
  const id = useId();
  return (
    <svg viewBox={MARK.viewBox} aria-hidden className={className}>
      <MarkGradients id={id} />
      <path d={MARK.front} fill={`url(#${id}-front)`} />
    </svg>
  );
}

// where the fold creases, and the dot's width, as fractions of the mark box; the dot sits in the top left corner
export const MARK_CREASE_Y = 82 / 295;
export const MARK_DOT = { size: 81 / 321 };
