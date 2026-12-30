// Uma vez por dia: confere pedidos sem resposta e, com a credencial do extrato, traz os últimos dias fechados.
import { confere, responder } from '../servidor/http.mjs'
import { temExtrato } from '../servidor/pagbank.mjs'
import { anotarRotina, conferirAbertos, importarExtrato } from '../servidor/registro.mjs'

export async function GET(req) {
  const s = process.env.CRON_SECRET
  if (!s || !confere(req.headers.get('authorization') || '', `Bearer ${s}`)) return responder({ erro: 'não autorizado' }, 401)
  const r = { pedidos: await conferirAbertos(40), extrato: [] }
  if (temExtrato()) for (const atras of [3, 2, 1]) {
    const dia = new Date(Date.now() - 3 * 3600e3 - atras * 86400e3).toISOString().slice(0, 10)
    try { r.extrato.push({ dia, ...await importarExtrato(dia) }) } catch (e) { console.error(e.message); r.extrato.push({ dia, erro: true }) }
  }
  await anotarRotina().catch(e => console.error(e.message))
  return responder(r)
}
