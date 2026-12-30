import { ehEquipe, ip, limitar, passe, rota } from '../servidor/http.mjs'
import { inscrever, posicaoAgora } from '../servidor/registro.mjs'

export const POST = rota(async (f, req) => {
  limitar('inscricao:' + ip(req), 20, 10)
  // Só a equipe fica sabendo que existe um modo de teste
  if (f.acao === 'situacao') { const p = await posicaoAgora(); return { aberta: p === 'Ligadas', teste: p === 'Teste' && ehEquipe(req) } }
  const ins = await inscrever(f, ehEquipe(req))
  return { passe: passe({ tipo: 'area', id: ins.id_inscricao }, 3), codigo: ins.id_inscricao }
})
