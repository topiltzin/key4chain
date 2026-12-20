// Tile-style artwork for SAMPLE records, so the development store looks like a store.
// It is not a photo of any product; real photos replace it through the admin screen.
const WHITE = "#f6f7fb";
const WARM = "#e9a23b";
const METAL = "#c7ccd6";

export type Art = "tile" | "drops" | "bowl" | "cord" | "carving" | "portrait";

const petals = (x: number, y: number, size: number, fill: string) =>
  [0, 90, 180, 270]
    .map(
      (turn) =>
        `<path transform="rotate(${turn} ${x} ${y})" fill="${fill}" d="M${x} ${y}
        c ${-size * 0.45} ${-size * 0.35} ${-size * 0.3} ${-size} 0 ${-size}
        c ${size * 0.3} 0 ${size * 0.45} ${size * 0.65} 0 ${size}z"/>`,
    )
    .join("") + `<circle cx="${x}" cy="${y}" r="${size * 0.16}" fill="${WARM}"/>`;

const ring = `<circle cx="500" cy="195" r="75" fill="none" stroke="${METAL}" stroke-width="24"/>`;

const drop = (x: number, color: string) =>
  `<path d="M${x} 190 q 70 0 70 75" fill="none" stroke="${METAL}" stroke-width="14"/>
   <path d="M${x} 270 C ${x + 190} 470 ${x + 170} 750 ${x} 750
     C ${x - 170} 750 ${x - 190} 470 ${x} 270z" fill="${WHITE}"/>
   ${petals(x, 590, 110, color)}`;

const chevrons = [0, 1, 2, 3, 4]
  .map(
    (row) =>
      `<path d="M410 ${330 + row * 80} l90 60 l90 -60" fill="none" stroke-linecap="round"
         stroke="${row % 2 ? WARM : WHITE}" stroke-width="44"/>`,
  )
  .join("");

const tassel = [420, 460, 500, 540, 580]
  .map(
    (x) =>
      `<path d="M500 720 L ${x + (x - 500)} 880" stroke="${WHITE}" stroke-width="16"
         stroke-linecap="round"/>`,
  )
  .join("");

const dots = [330, 390, 450, 560, 620]
  .map((x) => `<circle cx="${x}" cy="690" r="14" fill="${WARM}"/>`)
  .join("");

const shapes: Record<Art, (color: string) => string> = {
  tile: (color) =>
    `${ring}<rect x="478" y="240" width="44" height="90" rx="20" fill="${METAL}"/>
     <rect x="270" y="310" width="460" height="460" rx="56" fill="${WHITE}"/>
     <rect x="305" y="345" width="390" height="390" rx="34" fill="none" stroke="${color}"
       stroke-width="14"/>${petals(500, 540, 170, color)}`,
  drops: (color) => drop(330, color) + drop(670, color),
  bowl: (color) =>
    `<circle cx="500" cy="500" r="360" fill="${WHITE}"/>
     <circle cx="500" cy="500" r="315" fill="none" stroke="${color}" stroke-width="30"
       stroke-dasharray="46 30"/>
     <circle cx="500" cy="500" r="235" fill="none" stroke="${color}" stroke-width="12"/>
     ${petals(500, 500, 205, color)}
     <g transform="rotate(45 500 500)">${petals(500, 500, 120, WARM)}</g>`,
  cord: (color) =>
    `${ring}${chevrons}${tassel}
     <circle cx="500" cy="720" r="46" fill="${color}" stroke="${WHITE}" stroke-width="20"/>`,
  carving: (color) =>
    `${ring}<path d="M250 640 C 250 420 420 330 560 390 L 640 280 L 690 400 L 790 440 L 720 520
       C 720 700 600 760 470 740 L 440 830 L 390 830 L 400 720 C 320 710 250 690 250 640z"
       fill="${WHITE}"/>
     ${petals(500, 570, 100, color)}<circle cx="670" cy="440" r="16" fill="${color}"/>${dots}`,
  // Stands for "photo to come": a single large rosette, not a face or an avatar.
  portrait: (color) =>
    `<circle cx="500" cy="500" r="330" fill="${WHITE}"/>
     ${petals(500, 500, 290, color)}<g transform="rotate(45 500 500)">${petals(500, 500, 170, WARM)}</g>
     <circle cx="500" cy="500" r="52" fill="${WHITE}"/>`,
};

export function placeholderSvg(art: Art, color: string, width: number): string {
  // A faint repeated flower gives the ground the feel of a tiled wall.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${width}"
    viewBox="0 0 1000 1000">
    <defs><pattern id="p" width="125" height="125" patternUnits="userSpaceOnUse">
      <g opacity="0.1">${petals(62.5, 62.5, 50, WHITE)}</g></pattern></defs>
    <rect width="1000" height="1000" fill="${color}"/>
    <rect width="1000" height="1000" fill="url(#p)"/>
    ${shapes[art](color)}
    <text x="500" y="968" text-anchor="middle" font-family="sans-serif" font-size="34"
      fill="${WHITE}" opacity="0.8">SAMPLE</text></svg>`;
}
