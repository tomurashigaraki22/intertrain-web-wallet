export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Couldn't make the file."))),
      type,
      quality
    )
  );
}

// a PDF with one page per canvas, each a JPEG; PDF readers decode JPEG natively, so no library is needed
export async function pdfFromCanvases(canvases: HTMLCanvasElement[], pageWidth: number) {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  };
  const begin = (id: number) => {
    offsets[id - 1] = length;
    push(`${id} 0 obj\n`);
  };

  // objects: 1 catalog, 2 pages, then three per page: page, image, drawing
  const pageIds = canvases.map((_, index) => 3 + index * 3);
  push("%PDF-1.4\n");
  begin(1);
  push("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  begin(2);
  push(
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${canvases.length} >>\nendobj\n`
  );

  for (const [index, canvas] of canvases.entries()) {
    const jpeg = new Uint8Array(
      await (await canvasToBlob(canvas, "image/jpeg", 0.92)).arrayBuffer()
    );
    const pageHeight = Math.round((canvas.height / canvas.width) * pageWidth);
    const [pageId, imageId, drawId] = [
      pageIds[index],
      pageIds[index] + 1,
      pageIds[index] + 2,
    ] as const;
    begin(pageId);
    push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im${index} ${imageId} 0 R >> >> /Contents ${drawId} 0 R >>\nendobj\n`
    );
    begin(imageId);
    push(
      `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`
    );
    push(jpeg);
    push("\nendstream\nendobj\n");
    const draw = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im${index} Do Q`;
    begin(drawId);
    push(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream\nendobj\n`);
  }

  const xref = length;
  push(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
  for (const offset of offsets) push(`${String(offset).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

// on phones, the share sheet with the file attached (WhatsApp, Mail, Files); on computers, a download
export async function shareFile(blob: Blob, name: string, title: string) {
  const file = new File([blob], name, { type: blob.type });
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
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
