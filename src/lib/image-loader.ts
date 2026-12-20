import { IMAGE_WIDTHS, imageFile } from "./images";

// `src` is the image's R2 base name; the loader picks one of the stored widths.
export default function imageLoader({ src, width }: { src: string; width: number }): string {
  const stored = IMAGE_WIDTHS.find((candidate) => candidate >= width) ?? IMAGE_WIDTHS.at(-1)!;
  const base = process.env.NEXT_PUBLIC_IMAGE_BASE_URL || "/dev-images";
  return `${base}/${imageFile(src, stored)}`;
}
