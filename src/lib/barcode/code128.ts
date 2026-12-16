/**
 * Code 128 symbol patterns (set B), matching the JsBarcode CODE128 table.
 * Each entry is a binary bar mask. Index 106 is the 13-module stop symbol.
 */
const BARS = [
  11011001100, 11001101100, 11001100110, 10010011000, 10010001100, 10001001100,
  10011001000, 10011000100, 10001100100, 11001001000, 11001000100, 11000100100,
  10110011100, 10011011100, 10011001110, 10111001100, 10011101100, 10011100110,
  11001110010, 11001011100, 11001001110, 11011100100, 11001110100, 11101101110,
  11101001100, 11100101100, 11100100110, 11101100100, 11100110100, 11100110010,
  11011011000, 11011000110, 11000110110, 10100011000, 10001011000, 10001000110,
  10110001000, 10001101000, 10001100010, 11010001000, 11000101000, 11000100010,
  10110111000, 10110001110, 10001101110, 10111011000, 10111000110, 10001110110,
  11101110110, 11010001110, 11000101110, 11011101000, 11011100010, 11011101110,
  11101011000, 11101000110, 11100010110, 11101101000, 11101100010, 11100011010,
  11101111010, 11001000010, 11110001010, 10100110000, 10100001100, 10010110000,
  10010000110, 10000101100, 10000100110, 10110010000, 10110000100, 10011010000,
  10011000010, 10000110100, 10000110010, 11000010010, 11001010000, 11110111010,
  11000010100, 10001111010, 10100111100, 10010111100, 10010011110, 10111100100,
  10011110100, 10011110010, 11110100100, 11110010100, 11110010010, 11011011110,
  11011110110, 11110110110, 10101111000, 10100011110, 10001011110, 10111101000,
  10111100010, 11110101000, 11110100010, 10111011110, 10111101110, 11101011110,
  11110101110, 11010000100, 11010010000, 11010011100, 1100011101011,
] as const;

const START_B = 104;
const STOP = 106;

export class Code128Error extends Error {
  constructor(message: string) {
    super(message);
    this.name = "Code128Error";
  }
}

function symbolModules(symbol: number): boolean[] {
  const pattern = BARS[symbol];
  if (pattern == null) {
    throw new Code128Error("Barcode symbol is outside the Code 128 table.");
  }
  const width = symbol === STOP ? 13 : 11;
  const bits = pattern.toString().padStart(width, "0");
  return [...bits].map((bit) => bit === "1");
}

/** Encode a printable string as Code 128 set B. `true` modules are bars. */
export function encodeCode128B(value: string): boolean[] {
  if (!value) {
    throw new Code128Error("Barcode value is empty.");
  }
  if (value.length > 100) {
    throw new Code128Error("Barcode must be 100 characters or fewer.");
  }

  const data: number[] = [];
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code < 32 || code > 127) {
      throw new Code128Error(
        "Code 128 barcodes can only contain printable characters.",
      );
    }
    data.push(code - 32);
  }

  let checksum = START_B;
  data.forEach((code, index) => {
    checksum += code * (index + 1);
  });
  checksum %= 103;

  return [START_B, ...data, checksum, STOP].flatMap(symbolModules);
}

export function code128SvgMarkup(value: string, barHeight = 70): string {
  const encoded = encodeCode128B(value);
  const quiet = 10;
  const modules = [
    ...Array<boolean>(quiet).fill(false),
    ...encoded,
    ...Array<boolean>(quiet).fill(false),
  ];
  const rects: string[] = [];
  let x = 0;
  for (let i = 0; i < modules.length; ) {
    if (!modules[i]) {
      x += 1;
      i += 1;
      continue;
    }
    let run = 1;
    while (modules[i + run]) run += 1;
    rects.push(
      `<rect x="${x}" y="0" width="${run}" height="${barHeight}" fill="#111111"/>`,
    );
    x += run;
    i += run;
  }
  const width = modules.length;
  const safeLabel = value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${barHeight}" role="img" aria-label="Code 128 ${safeLabel}"><rect width="${width}" height="${barHeight}" fill="#ffffff"/>${rects.join("")}</svg>`;
}
