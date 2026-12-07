/**
 * Mandanten-Theming.
 * Aus zwei CI-Farben (primary, accent) entsteht das komplette Farbsystem.
 * Alle Ableitungen laufen in OKLCH, damit Helligkeit über alle Farbtöne gleich wirkt.
 * Kontraste werden automatisch auf WCAG 2.2 AA (4.5:1) gebracht.
 */
import type { Tenant } from '@/types'

type RGB = [number, number, number]
type OKLCH = [l: number, c: number, h: number]

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)

export function hexToRgb(hex: string): RGB {
  let h = hex.replace('#', '')
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB
}

const rgbToHex = (rgb: RGB) =>
  '#' + rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')

export function hexToOklch(hex: string): OKLCH {
  const [r, g, b] = hexToRgb(hex).map(toLinear) as RGB
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360]
}

function oklchToRgbRaw([L, C, H]: OKLCH): RGB {
  const a = C * Math.cos((H * Math.PI) / 180)
  const b = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

/** OKLCH → Hex. Liegt die Farbe außerhalb von sRGB, wird die Sättigung reduziert. */
export function oklchToHex([L, C, H]: OKLCH): string {
  let c = C
  for (let i = 0; i < 40; i++) {
    const raw = oklchToRgbRaw([L, c, H])
    if (raw.every((v) => v >= -0.0005 && v <= 1.0005)) break
    c *= 0.94
  }
  return rgbToHex(oklchToRgbRaw([L, c, H]).map((v) => toGamma(Math.max(0, v))) as RGB)
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(toLinear) as RGB
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG-Kontrastverhältnis zweier Farben (1 bis 21). */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number]
  return (x + 0.05) / (y + 0.05)
}

/** Dunkelt eine Farbe so weit ab, bis sie auf `bg` das geforderte Kontrastverhältnis erreicht. */
export function ensureContrast(hex: string, bg: string, ratio = 4.5): string {
  let [l, c, h] = hexToOklch(hex)
  let out = hex
  while (contrast(out, bg) < ratio && l > 0.12) {
    l -= 0.01
    out = oklchToHex([l, c, h])
  }
  return out
}

export interface DerivedTheme {
  vars: Record<string, string>
  /** Für das Branding-Studio: wurde die CI-Farbe für Lesbarkeit angepasst? */
  report: { primaryOnWhite: number; solid: string; text: string; onBrand: string; adjusted: boolean }
}

const RADII: Record<Tenant['shape'], Record<string, string>> = {
  sharp: { '--r-xs': '2px', '--r-s': '3px', '--r-m': '4px', '--r-l': '6px', '--r-xl': '8px', '--r-pill': '4px' },
  soft: { '--r-xs': '6px', '--r-s': '10px', '--r-m': '14px', '--r-l': '20px', '--r-xl': '28px', '--r-pill': '999px' },
  round: { '--r-xs': '9px', '--r-s': '14px', '--r-m': '20px', '--r-l': '28px', '--r-xl': '38px', '--r-pill': '999px' },
}

export function deriveTheme(brand: Tenant['brand'], shape: Tenant['shape'] = 'soft'): DerivedTheme {
  const [l, c, h] = hexToOklch(brand.primary)
  const neutral = brand.tone === 'neutral'
  const tint = (L: number, f: number, max: number) => oklchToHex([L, neutral ? 0.003 : Math.min(c * f, max), h])

  const ink = tint(0.245, 0.16, 0.022)
  const deep = tint(0.27, 0.42, 0.055)

  // Helle CI-Farben (Gelb, Lime, Hellblau) behalten ihren Ton und bekommen dunkle Schrift.
  const isLight = l > 0.74
  const solid = isLight || brand.strictColors ? brand.primary : ensureContrast(brand.primary, '#ffffff')
  const onBrand = isLight ? (contrast(solid, ink) >= 4.5 ? ink : '#000000') : '#ffffff'
  const [sl, sc] = hexToOklch(solid)
  const [al, ac, ah] = hexToOklch(brand.accent)
  const soft = tint(0.952, 0.3, 0.034)
  const accentSoft = oklchToHex([Math.max(0.945, Math.min(al, 0.96)), Math.min(ac * 0.4, 0.06), ah])
  // Links und Preise stehen auf Weiß, auf der hellen Bühne und auf Aushängen: überall lesbar.
  const text = [soft, accentSoft].reduce((t, bg) => ensureContrast(t, bg, 4.6), brand.primary)

  return {
    vars: {
      '--brand': brand.primary,
      '--brand-solid': solid,
      '--brand-solid-hover': oklchToHex([sl - 0.05, sc, h]),
      '--brand-solid-press': oklchToHex([sl - 0.09, sc, h]),
      '--on-brand': onBrand,
      '--brand-text': text,
      '--brand-soft': soft,
      '--brand-softer': tint(0.978, 0.14, 0.014),
      '--brand-line': tint(0.865, 0.45, 0.06),
      '--brand-deep': deep,
      '--brand-deep-2': tint(0.335, 0.42, 0.06),
      // Neutrale Marken setzen auf der dunklen Abfahrtstafel die Akzentfarbe ein.
      '--brand-on-deep': neutral ? oklchToHex([Math.max(al, 0.82), ac, ah]) : tint(0.86, 0.5, 0.085),
      '--accent': brand.accent,
      '--on-accent': [ink, '#ffffff', '#000000'].find((t) => contrast(brand.accent, t) >= 4.5) ?? '#000000',
      '--accent-soft': accentSoft,
      '--ink': ink,
      '--ink-2': tint(0.44, 0.14, 0.018),
      '--ink-3': tint(0.505, 0.12, 0.016),
      '--line': tint(0.918, 0.07, 0.009),
      '--line-strong': tint(0.8, 0.1, 0.014),
      '--bg': tint(0.979, 0.04, 0.005),
      '--surface': '#ffffff',
      '--surface-2': tint(0.962, 0.06, 0.008),
      '--shadow-color': hexToRgb(deep).map((v) => Math.round(v * 255)).join(' '),
      // Brücke zu Bootstrap 5.3: eingebettete Portal-Bausteine erben die Mandantenfarbe.
      '--bs-primary': solid,
      '--bs-primary-rgb': hexToRgb(solid).map((v) => Math.round(v * 255)).join(','),
      '--bs-link-color': text,
      ...RADII[shape],
    },
    report: {
      primaryOnWhite: contrast(brand.primary, '#ffffff'),
      solid,
      text,
      onBrand,
      adjusted: solid.toLowerCase() !== brand.primary.toLowerCase(),
    },
  }
}

export function applyTheme(theme: DerivedTheme, root: HTMLElement = document.documentElement) {
  for (const [k, v] of Object.entries(theme.vars)) root.style.setProperty(k, v)
}
