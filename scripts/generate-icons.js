/**
 * Generates icon-192.png and icon-512.png from icon.svg.
 * Run once: node scripts/generate-icons.js
 * Requires: npm install -D sharp
 */
import { createRequire } from 'module'
import { readFileSync, writeFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dir = dirname(fileURLToPath(import.meta.url))
const root  = resolve(__dir, '..')

let sharp
try {
  const req = createRequire(import.meta.url)
  sharp = req('sharp')
} catch {
  console.error('Run: npm install -D sharp')
  process.exit(1)
}

const src = resolve(root, 'public/icons/icon.svg')
const svg = readFileSync(src)

for (const size of [192, 512]) {
  const out = resolve(root, `public/icons/icon-${size}.png`)
  await sharp(svg).resize(size, size).png().toFile(out)
  console.log(`Generated ${out}`)
}
