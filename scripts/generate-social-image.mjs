import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const output = join(process.cwd(), "public", "sudoku-social.png");
const cells = [5, "", 3, "", 7, "", 9, "", 2]
  .map((digit, index) => {
    const x = 104 + (index % 3) * 92;
    const y = 176 + Math.floor(index / 3) * 92;
    return `<rect x="${x}" y="${y}" width="92" height="92" fill="#fcfbf7" stroke="#8fa99b" stroke-width="2"/>
      <text x="${x + 46}" y="${y + 62}" text-anchor="middle" font-family="Arial, sans-serif" font-size="48" font-weight="700" fill="#202a26">${digit}</text>`;
  })
  .join("");

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f3f1ea"/>
  <circle cx="1120" cy="-40" r="260" fill="none" stroke="#dde8df" stroke-width="54"/>
  <circle cx="40" cy="680" r="210" fill="none" stroke="#dde8df" stroke-width="2"/>
  <rect x="96" y="168" width="292" height="292" rx="8" fill="#fcfbf7" stroke="#315a47" stroke-width="8"/>
  ${cells}
  <text x="474" y="286" font-family="Arial, sans-serif" font-size="92" font-weight="800" letter-spacing="12" fill="#202a26">SUDOKU</text>
  <text x="478" y="352" font-family="Arial, sans-serif" font-size="34" font-weight="600" letter-spacing="4" fill="#486f5c">9 × 9 · FREE · ONLINE</text>
  <text x="478" y="408" font-family="Arial, sans-serif" font-size="24" fill="#68716c">kvantose.github.io</text>
</svg>`;

await mkdir(join(process.cwd(), "public"), { recursive: true });
await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(output);
