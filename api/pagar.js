import { Erro, abrirPasse, areaAberta, limitar, rota } from '../servidor/http.mjs'
import * as r from '../servidor/registro.mjs'

export const POST = rota(async f => {
  if (!areaAberta()) throw new Erro(403, 'As inscrições ainda não abriram.')
  const { id } = abrirPasse(f.passe, 'area')
  if (f.acao === 'conferir') {
    limitar('conferir:' + id, 30)
    const x = await r.conferirPedido(f.pedido)
    if (x.id !== id) throw new Erro(404, 'Pedido desconhecido.')
    return { pago: x.pago, recusado: x.recusado, ...(x.pago && { area: await r.area(id) }) }
  }
  limitar('pagar:' + id, 12, 5)
  if (f.acao === 'pix') return r.pagarPix(id, f)
  if (f.acao === 'opcoes') return r.opcoesCartao(id, f.bin)
  if (f.acao === 'cartao') return r.pagarCartao(id, f)
  throw new Erro(400, 'Não entendi o pedido.')
})
