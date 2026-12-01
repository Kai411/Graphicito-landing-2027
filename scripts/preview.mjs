// Turns the PREVIEW=1 client build into a page body that a static preview host can wrap,
// with every asset path relative to the page. Usage: PREVIEW=1 nuxt generate && node scripts/preview.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const dir = '.output/public'
let html = readFileSync(`${dir}/index.html`, 'utf8')
const head = html.match(/<head>([\s\S]*?)<\/head>/)[1]
const body = html.match(/<body>([\s\S]*?)<\/body>/)[1]
const fix = s => s.replaceAll('"/assets/', '"./assets/').replace(/<meta charset="utf-8">/, '').replace(/<meta name="viewport"[^>]*>/, '')
writeFileSync(`${dir}/preview.html`, `${fix(head)}\n${fix(body).replace('cdnURL:""', 'cdnURL:"./"')}\n`)
console.log('wrote', `${dir}/preview.html`)
