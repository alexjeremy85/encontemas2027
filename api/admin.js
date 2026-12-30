import { Erro, confere, encargoDe, hmac, ip, limitar, passe, responder, rota } from '../servidor/http.mjs'
import * as r from '../servidor/registro.mjs'

// Uma senha por encargo, para o registro dizer quem fez
const SENHAS = { 'Inscrições': 'SENHA_INSCRICOES', 'Coordenação': 'SENHA_COORDENACAO', 'Tesouraria': 'SENHA_TESOURARIA' }
const biscoito = (v, s) => `__Host-equipe=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${s}`

export const POST = rota(async (f, req) => {
  if (f.acao === 'entrar') {
    limitar('equipe:' + ip(req), 6, 15)
    const certa = process.env[SENHAS[f.encargo]]
    await new Promise(s => setTimeout(s, 400))
    if (!certa || certa.length < 10) throw new Erro(503, 'A senha desse encargo ainda não foi configurada.')
    if (!confere(hmac(String(f.senha ?? '')), hmac(certa))) throw new Erro(401, 'Senha errada.')
    return responder({ encargo: f.encargo }, 200, { 'set-cookie': biscoito(passe({ tipo: 'equipe', encargo: f.encargo }, 8), 8 * 3600) })
  }
  if (f.acao === 'sair') return responder({}, 200, { 'set-cookie': biscoito('', 0) })
  const encargo = encargoDe(req)
  let extra = {}
  switch (f.acao) {
    case 'ver': break
    case 'pagamento': await r.pagamentoManual(encargo, f); break
    case 'transferir': await r.transferir(String(f.id), f, encargo); break
    case 'aval': case 'desfazer': await r.decidirTransferencia(encargo, f.transferencia, f.acao); break
    case 'cancelar': case 'reativar': await r.mudarInscricao(encargo, String(f.id), f.acao, f.motivo); break
    case 'conferir': extra = { conferidos: await r.conferirAbertos() }; break
    case 'posicao': await r.mudarPosicao(encargo, f.valor); break
    case 'ligacoes': return { ligacoes: await r.conferirLigacoes(encargo) } // antes do painel: funciona mesmo com a planilha fora
    default: throw new Erro(400, 'Não entendi o pedido.')
  }
  return { encargo, ...extra, ...await r.painel() }
})
