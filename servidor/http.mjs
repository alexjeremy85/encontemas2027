// O que toda rota usa: respostas, limite de tentativas e passes assinados.
import { createHmac, timingSafeEqual } from 'node:crypto'

export class Erro extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra } }
export const responder = (corpo, status = 200, cab = {}) => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cab } })

export const oficial = () => process.env.VERCEL_ENV === 'production'

const segredo = () => { const s = process.env.SEGREDO_DO_SITE; if (!s || s.length < 32) throw new Erro(503, 'O site ainda não foi configurado.'); return s }
export const hmac = t => createHmac('sha256', segredo()).update(t).digest('base64url')
export const confere = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y) }
export function passe(dados, horas) {
  const c = Buffer.from(JSON.stringify({ ...dados, ate: Date.now() + horas * 3600e3 })).toString('base64url')
  return `${c}.${hmac('passe:' + c)}`
}
export function abrirPasse(t, tipo) {
  const [c, a] = String(t ?? '').split('.')
  if (c && a && confere(a, hmac('passe:' + c))) {
    const d = JSON.parse(Buffer.from(c, 'base64url'))
    if (d.tipo === tipo && d.ate > Date.now()) return d
  }
  throw new Erro(401, 'Por segurança, entre de novo.')
}

// A equipe entra por um cookie que o JavaScript da página não lê
export const encargoDe = req => abrirPasse(/(?:^|; )__Host-equipe=([^;]+)/.exec(req.headers.get('cookie') || '')?.[1], 'equipe').encargo
export const ehEquipe = req => { try { return Boolean(encargoDe(req)) } catch { return false } }

const vezes = new Map()
export function limitar(chave, max, minutos = 1) {
  const t = Date.now(), l = (vezes.get(chave) || []).filter(x => x > t - minutos * 60e3)
  if (vezes.size > 5000) vezes.clear()
  l.push(t); vezes.set(chave, l)
  if (l.length > max) throw new Erro(429, 'Muitas tentativas. Aguarde um pouco e tente de novo.')
}
export const ip = req => req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0] || 'local'

export function rota(fn) {
  return async req => {
    try {
      const origem = req.headers.get('origin')
      if (origem && new URL(origem).host !== (req.headers.get('x-forwarded-host') || req.headers.get('host'))) throw new Erro(403, 'Pedido recusado.')
      let corpo
      try { const t = await req.text(); if (t.length > 20000) throw 0; corpo = JSON.parse(t) } catch { throw new Erro(400, 'Não entendi o pedido.') }
      if (!corpo || typeof corpo !== 'object') throw new Erro(400, 'Não entendi o pedido.')
      const r = await fn(corpo, req)
      return r instanceof Response ? r : responder(r)
    } catch (e) {
      if (e instanceof Erro) return responder({ erro: e.message, ...e.extra }, e.status)
      console.error('erro na rota:', e?.message)
      return responder({ erro: 'Algo não funcionou aqui. Se você estava pagando, veja em Minha inscrição se já entrou antes de tentar de novo.' }, 500)
    }
  }
}
