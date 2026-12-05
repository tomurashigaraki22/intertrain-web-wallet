import qrcode from "qrcode-generator";
import { useMemo } from "react";
import { KashMark } from "@/components/ui/kash-mark";
import { cn } from "@/lib/utils";

// high error correction leaves room for the Kash mark in the middle
function qrSvg(text: string) {
  const code = qrcode(0, "H");
  code.addData(text);
  code.make();
  return code.createSvgTag({ cellSize: 6, margin: 0, scalable: true });
}

export function QrCode({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const svg = useMemo(() => qrSvg(value), [value]);
  return (
    <div className={cn("relative rounded-card bg-white p-3.5 shadow-raised", className)}>
      <div
        role="img"
        aria-label={label}
        className="size-48 [&_svg]:size-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <span className="absolute inset-0 m-auto grid size-11 place-items-center rounded-control bg-brand-solid text-brand-on-solid ring-4 ring-white">
        <KashMark className="size-7" />
      </span>
    </div>
  );
}
