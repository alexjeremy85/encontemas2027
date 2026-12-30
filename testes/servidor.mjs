// Site completo neste computador, com Google e PagBank de mentira: node testes/servidor.mjs
// GET /teste/pagar paga no "banco" o último PIX gerado e manda o aviso, como o PagBank faria.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import * as sim from './simuladores.mjs'

execFileSync('node', ['montar.mjs'], { env: { ...process.env, MODO_TESTE: '1' }, stdio: 'inherit' })
sim.ambiente(); sim.ligar(); if (process.env.POSICAO) sim.ligar_chave(process.env.POSICAO)
if (process.env.CHAVE_CARTAO) sim.banco.chave = process.env.CHAVE_CARTAO
const rotas = {}
for (const n of ['inscricao', 'situacao', 'area', 'pagar', 'admin', 'aviso-pagbank', 'rotina']) rotas['/api/' + n] = await import(`../api/${n}.js`)
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' }
const regras = JSON.parse(readFileSync('vercel.json')).headers.flatMap(h => (h.source === '/(.*)' ? h.headers : []))
const porta = process.env.PORT || 4173

createServer(async (q, s) => {
  const u = new URL(q.url, 'http://localhost:' + porta)
  for (const { key, value } of regras) if (key !== 'Strict-Transport-Security') s.setHeader(key, value.replace('; upgrade-insecure-requests', ''))
  if (u.pathname === '/teste/pagar') {
    const id = Object.keys(sim.banco.pedidos).filter(i => sim.banco.pedidos[i].qr_codes && !sim.banco.pedidos[i].charges).at(-1)
    if (id) await rotas['/api/aviso-pagbank'].POST(sim.aviso(sim.pagarNoBanco(id)))
    return s.end(id || 'nada a pagar')
  }
  const r = rotas[u.pathname]?.[q.method]
  if (r) {
    const corpo = []; for await (const c of q) corpo.push(c)
    const x = await r(new Request(u, { method: q.method, headers: { ...q.headers, 'x-real-ip': '10.1.' + (Math.random() * 250 | 0) + '.' + (Math.random() * 250 | 0) }, ...(q.method === 'POST' && { body: Buffer.concat(corpo) }) }))
    x.headers.forEach((v, k) => s.setHeader(k, v)); s.statusCode = x.status
    return s.end(Buffer.from(await x.arrayBuffer()))
  }
  let f = 'publico' + (u.pathname === '/' ? '/index.html' : u.pathname)
  if (!extname(f)) f += '.html'
  if (f.includes('..') || !existsSync(f)) return s.writeHead(404).end()
  s.setHeader('content-type', tipos[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f))
}).listen(porta, () => console.log('http://localhost:' + porta))
