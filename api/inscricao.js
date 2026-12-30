import { Erro, abertas, ip, limitar, passe, rota } from '../servidor/http.mjs'
import { inscrever } from '../servidor/registro.mjs'

export const POST = rota(async (f, req) => {
  if (!abertas()) throw new Erro(403, 'As inscrições ainda não abriram.')
  limitar('inscricao:' + ip(req), 10, 10)
  const ins = await inscrever(f)
  return { passe: passe({ tipo: 'area', id: ins.id_inscricao }, 3), codigo: ins.id_inscricao }
})
