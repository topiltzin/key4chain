export const IMAGE_WIDTHS = [480, 960, 1600] as const;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function imageFile(key: string, width: number): string {
  return `${key}-${width}.jpg`;
}
