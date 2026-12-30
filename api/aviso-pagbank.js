// O PagBank avisa aqui a cada mudança. O aviso só diz qual pedido olhar: a baixa usa a consulta feita ao próprio PagBank.
import { responder } from '../servidor/http.mjs'
import { avisoAssinado } from '../servidor/pagbank.mjs'
import { anotarAviso, conferirPedido } from '../servidor/registro.mjs'

export async function POST(req) {
  const bruto = await req.text()
  let id
  try { id = JSON.parse(bruto).id } catch { /* formato desconhecido */ }
  if (!/^ORDE_[A-Za-z0-9-]{10,60}$/.test(id || '')) return responder({ recebido: true, ignorado: true })
  if (!avisoAssinado(bruto, req.headers.get('x-authenticity-token'))) console.warn('aviso sem assinatura válida, conferindo no PagBank:', id)
  try {
    const r = await conferirPedido(id)
    if (r.pago) await anotarAviso(id).catch(e => console.error('aviso sem carimbo:', e.message))
    return responder({ recebido: true, pago: r.pago })
  } catch (e) {
    if (e.pagbank === 404) return responder({ recebido: true, ignorado: true })
    console.error('aviso não registrado:', id, e.message)
    return responder({ erro: 'tente de novo' }, 503) // o PagBank reenvia
  }
}
