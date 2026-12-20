"use client";

import { IMAGE_WIDTHS } from "@/lib/images";

// Re-encoding on a canvas also strips location and camera metadata.
export async function resizeToJpegs(file: File): Promise<Map<number, Blob>> {
  const source = await createImageBitmap(file, { imageOrientation: "from-image" });
  const entries = await Promise.all(
    IMAGE_WIDTHS.map(async (width) => {
      const scale = Math.min(1, width / source.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(source.width * scale);
      canvas.height = Math.round(source.height * scale);
      const context = canvas.getContext("2d")!;
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.85),
      );
      if (!blob) throw new Error("The image could not be encoded.");
      return [width, blob] as const;
    }),
  );
  source.close();
  return new Map(entries);
}
