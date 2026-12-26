/**
 * The signature colour journey. One number (0 = red, 1 = green) drives every
 * colour on the page. Mixing happens in OKLab so the midpoint stays a clean
 * aged bronze instead of the muddy brown that RGB mixing produces.
 * Change the colours here and the whole site follows.
 */
type Ramp = [string, string, string]; // red, meeting point, green

const RAMPS = {
  mark: ["#c4243f", "#b08d57", "#2fa678"],
  bg: ["#12030a", "#0e0b08", "#02110b"],
  surface: ["#22060f", "#17130d", "#062016"],
  line: ["#4a1a26", "#3d3424", "#17442f"],
  accent: ["#e0687c", "#cdb07a", "#6fcca3"],
} satisfies Record<string, Ramp>;

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function toLab(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function toRgb([L, a, b]: number[]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => Math.round(Math.min(1, Math.max(0, toGamma(c))) * 255));
  return `rgb(${rgb.join(" ")})`;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

function sample(ramp: Ramp, t: number) {
  const x = clamp(t) * 2;
  const i = x < 1 ? 0 : 1;
  const k = x - i;
  const from = toLab(ramp[i]);
  const to = toLab(ramp[i + 1]);
  return toRgb(from.map((v, n) => v + (to[n] - v) * k));
}

export function spectrum(progress: number): Record<string, string> {
  const p = clamp(progress);
  return {
    // The lintel turns first and the columns follow, so red and green
    // are both present in the mark through the middle of the page.
    "--mark-top": sample(RAMPS.mark, p * 1.3),
    "--mark-bottom": sample(RAMPS.mark, p * 1.3 - 0.3),
    "--bg": sample(RAMPS.bg, p),
    "--surface": sample(RAMPS.surface, p),
    "--line": sample(RAMPS.line, p),
    "--accent": sample(RAMPS.accent, p),
    "--red": String(clamp(1 - p * 1.25)),
    "--green": String(clamp(p * 1.25 - 0.25)),
  };
}
