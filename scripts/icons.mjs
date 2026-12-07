/**
 * Symbole ergänzen:  npm run icons -- name1 name2
 * Namen von https://icons.getbootstrap.com. Schreibt src/components/base/icons.ts neu, damit nur
 * verwendete Symbole im Bundle landen und IconName typsicher bleibt.
 */
import fs from 'node:fs'

const file = 'src/components/base/icons.ts'
const existing = [...fs.readFileSync(file, 'utf8').matchAll(/icons\/([a-z0-9-]+)\.svg/g)].map((m) => m[1])
const names = [...new Set([...existing, ...process.argv.slice(2)])].sort()
const missing = names.filter((n) => !fs.existsSync(`node_modules/bootstrap-icons/icons/${n}.svg`))
if (missing.length) {
  console.error('Gibt es nicht in bootstrap-icons:', missing.join(', '))
  process.exit(1)
}
const id = (n) => `i_${n.replace(/-/g, '_')}`
fs.writeFileSync(
  file,
  `// Automatisch erzeugt. Neue Symbole: npm run icons -- <name>\n// Bootstrap Icons, dieselbe Familie wie im Vorteilsportal.\n${names.map((n) => `import ${id(n)} from 'bootstrap-icons/icons/${n}.svg?raw'`).join('\n')}\n\nexport const icons = {\n${names.map((n) => `  '${n}': ${id(n)},`).join('\n')}\n} as const\n\nexport type IconName = keyof typeof icons\n`,
)
console.log(`${names.length} Symbole`)
