import { describe, expect, it } from 'vitest'
import { contrast, deriveTheme, hexToOklch, oklchToHex } from '@/lib/theme'

/** Absichtlich schwierige CI-Farben: sehr hell, sehr dunkel, grau, grell. */
const colors = ['#1C87B8', '#FFC400', '#0B6B4F', '#A3195B', '#000000', '#FFFFFF', '#E30613', '#B9CB4C', '#00FFFF', '#808080', '#FF6A00']

describe('Farbableitung', () => {
  it.each(colors.flatMap((c) => [[c, 'tinted'], [c, 'neutral']] as const))('%s (%s) bleibt überall lesbar (WCAG AA)', (primary, tone) => {
    const { vars } = deriveTheme({ primary, accent: '#B9CB4C', tone })
    const v = (k: string) => vars[k]!
    expect(contrast(v('--brand-solid'), v('--on-brand'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(v('--brand-text'), '#ffffff')).toBeGreaterThanOrEqual(4.5)
    expect(contrast(v('--brand-text'), v('--brand-soft'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(v('--ink-3'), v('--brand-soft'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(v('--brand-on-deep'), v('--brand-deep'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#ffffff', v('--brand-deep'))).toBeGreaterThanOrEqual(7)
  })

  it.each(colors)('Akzent %s bekommt passende Schrift', (accent) => {
    const { vars } = deriveTheme({ primary: '#1C87B8', accent })
    expect(contrast(accent, vars['--on-accent']!)).toBeGreaterThanOrEqual(4.5)
  })

  it('lässt ausreichend dunkle CI-Farben unverändert', () => {
    expect(deriveTheme({ primary: '#0B6B4F', accent: '#F28C38' }).report.adjusted).toBe(false)
  })

  it('respektiert strictColors', () => {
    expect(deriveTheme({ primary: '#1C87B8', accent: '#B9CB4C', strictColors: true }).vars['--brand-solid']).toBe('#1C87B8')
  })

  it.each(colors)('%s übersteht die Umrechnung nach OKLCH und zurück', (hex) => {
    expect(oklchToHex(hexToOklch(hex)).toLowerCase()).toBe(hex.toLowerCase())
  })
})
