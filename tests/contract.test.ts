import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** http.ts und docs/openapi.yaml dürfen nicht auseinanderlaufen. */
const normalize = (p: string) => p.replace(/\$\{qs\(.*$/, '').replace(/\$\{[^}]+\}|\{[^}]+\}/g, '{}')

describe('REST-Vertrag', () => {
  const http = readFileSync('src/api/http.ts', 'utf8')
  const used = [...http.matchAll(/request(?:<[^(]+>)?\((.+?),\s*[`'](\/[^`']*)[`']/g)].flatMap(([, m, path]) => [...m!.matchAll(/'([A-Z]+)'/g)].map(([, verb]) => `${verb} ${normalize(path!)}`))

  const documented: string[] = []
  let path = ''
  for (const line of readFileSync('docs/openapi.yaml', 'utf8').split('\n')) {
    const p = line.match(/^ {2}(\/\S*):\s*$/)
    if (p) path = p[1]!
    const verb = line.match(/^ {4}(get|post|put|patch|delete):/)
    if (verb && path) documented.push(`${verb[1]!.toUpperCase()} ${normalize(path)}`)
  }

  it('findet Aufrufe', () => expect(used.length).toBeGreaterThan(25))
  it.each([...new Set(used)])('%s ist in openapi.yaml beschrieben', (call) => expect(documented).toContain(call))
})
