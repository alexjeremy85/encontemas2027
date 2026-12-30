import { Erro, abrirPasse, areaAberta, ip, limitar, passe, rota } from '../servidor/http.mjs'
import * as r from '../servidor/registro.mjs'

export const POST = rota(async (f, req) => {
  if (!areaAberta()) throw new Erro(403, 'As inscrições ainda não abriram.')
  if (f.acao === 'entrar') {
    limitar('entrar:' + ip(req), 12, 5)
    const { ins, d } = await r.entrar(f.documento)
    return { passe: passe({ tipo: 'area', id: ins.id_inscricao }, 3), area: r.resumoArea(ins, d) }
  }
  const { id } = abrirPasse(f.passe, 'area')
  limitar('area:' + id, 40)
  switch (f.acao) {
    case 'ver': break
    case 'parcelas': await r.refazerParcelas(id, Number(f.parcelas), Number(f.dia)); break
    case 'transferir': limitar('senha:' + id, 6, 10); { const t = await r.transferir(id, f); return { ...t, area: await r.area(id) } }
    case 'aceitar': case 'recusar': await r.responderTransferencia(id, f.transferencia, f.acao === 'aceitar'); break
    case 'cancelar': await r.cancelarTransferencia(id, f.transferencia); break
    default: throw new Erro(400, 'Não entendi o pedido.')
  }
  return { area: await r.area(id) }
})
