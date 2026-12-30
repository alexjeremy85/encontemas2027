// O que acontece com inscrições, pagamentos e transferências.
import { randomBytes } from 'node:crypto'
import { Erro, oficial } from './http.mjs'
import * as pag from './pagbank.mjs'
import { orientar, ler, gravacao } from './planilha.mjs'
import { POSICOES, REAL, TOTAL, acharInscricao, ajuste, centavos, cpfValido, dataISO, digitos, dividir, documento, doSerial, ehTeste, hoje, maximoPix, passaporte, posicao, primeiroNome, reais, regra, serial, situacaoDe, vencimentos } from './regras.mjs'

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const codigo = (p, n = 5) => `${p}-${Array.from(randomBytes(n), b => ALFABETO[b % ALFABETO.length]).join('')}`
const porId = (d, id) => d.inscricoes.find(i => String(i.id_inscricao) === id) || (() => { throw new Erro(404, 'Não achei essa inscrição.') })()
const nota = (ins, acao, detalhes, quem) => ({ data_hora: serial(), id_inscricao: ins?.id_inscricao, nome: ins?.nome, acao, detalhes, feito_por: quem })
const texto = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max)
const sim = v => (v ? 'Sim' : 'Não')
const R$ = c => 'R$ ' + (c / 100).toFixed(2).replace('.', ',')

const linhasParcelas = (ins, valores, dias, desde = 1) => valores.map((v, i) => ({
  id_parcela: codigo('PAR', 8), id_inscricao: ins.id_inscricao, nome: ins.nome, numero: desde + i, total_parcelas: valores.length + desde - 1, vencimento: dias[i], valor: reais(v), teste: ins.teste }))
const semTeste = (ins, d) => { if (ehTeste(ins) && posicao(d) !== 'Teste') throw new Erro(403, 'Esta inscrição é de teste e o modo de teste está desligado.') }

/* Inscrição */
export async function inscrever(f, equipe = false) {
  const d = await ler(), pos = posicao(d), teste = pos === 'Teste'
  if (pos === 'Desligadas' || (teste && !equipe)) throw new Erro(403, 'As inscrições não estão abertas.')
  const erros = {}
  const exige = (c, ok, msg) => { if (!ok) erros[c] = msg }
  const tipo = f.documento_tipo === 'Passaporte' ? 'Passaporte' : 'CPF'
  const doc = tipo === 'CPF' ? digitos(f.documento) : passaporte(f.documento)
  const email = texto(f.email, 120).toLowerCase(), pais = digitos(f.cod_pais) || '55', fone = digitos(f.telefone), nome = texto(f.nome, 100)
  exige('nome', nome.split(' ').length > 1, 'Escreva nome e sobrenome. Pode ser o nome social.')
  exige('documento', tipo === 'CPF' ? cpfValido(doc) : /^[A-Z0-9]{5,20}$/.test(doc), tipo === 'CPF' ? 'Esse CPF não existe. Confira os números.' : 'Confira o número do passaporte.')
  exige('email', /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email), 'Confira o e-mail.')
  exige('telefone', pais === '55' ? /^[1-9]\d{9,10}$/.test(fone) : fone.length >= 6 && fone.length <= 15, pais === '55' ? 'Escreva o DDD e o número.' : 'Confira o telefone.')
  exige('cidade_pais', texto(f.cidade_pais).length > 1, 'Escreva sua cidade.')
  exige('como_soube', texto(f.como_soube), 'Escolha uma opção.')
  exige('maior_idade', f.maior_idade === true, 'O evento é só para maiores de 18 anos.')
  exige('aceite_lgpd', f.aceite_lgpd === true, 'É preciso aceitar para se inscrever.')
  exige('aceite_desistencia', f.aceite_desistencia === true, 'É preciso aceitar para se inscrever.')
  const forma = ['PIX', 'Cartão', 'Transferência'].includes(f.forma) ? f.forma : null
  exige('forma', forma, 'Escolha uma opção.')
  const n = forma === 'PIX' ? Number(f.parcelas) : 1, diaV = Number(f.dia)
  if (forma === 'PIX') {
    exige('parcelas', Number.isInteger(n) && n >= 1 && n <= maximoPix(), `Escolha de 1 a ${maximoPix()} vezes.`)
    exige('dia', n === 1 || regra.dias_vencimento.includes(diaV), 'Escolha o dia.')
  }
  if (Object.keys(erros).length) throw new Erro(422, 'Confira os campos marcados.', { campos: erros })

  const ja = acharInscricao(doc, d, teste)
  if (ja && !teste && !situacaoDe(ja, d).encerrada) throw new Erro(409, 'Já existe uma inscrição com esse documento.', { ja_inscrita: true })
  if (!teste && d.inscricoes.filter(i => !ehTeste(i) && !situacaoDe(i, d).encerrada).length >= regra.limite) throw new Erro(409, 'As inscrições chegaram ao limite. Fale com a equipe.')

  let id; do id = codigo('INS'); while (d.inscricoes.some(i => i.id_inscricao === id))
  // No teste, cada parcela custa R$ 1,00. Quem vai receber transferência fica com R$ 3,00, para sobrar o que dividir.
  const total = teste ? REAL * (forma === 'Transferência' ? 3 : n) : TOTAL
  const ins = {
    id_inscricao: id, data_inscricao: serial(), nome, valor_total: reais(total), forma_pagamento: forma, numero_parcelas: n, dia_vencimento: forma === 'PIX' && n > 1 ? diaV : '',
    documento_tipo: tipo, documento_numero: doc, email, cod_pais: '+' + pais, telefone: fone, cidade_pais: texto(f.cidade_pais), grupo_escolha: texto(f.grupo_escolha), csa: texto(f.csa),
    possui_deficiencia: sim(f.possui_deficiencia), descricao_necessidades: f.possui_deficiencia ? texto(f.descricao_necessidades, 800) : '', interesse_transfer: sim(f.interesse_transfer),
    grupo_pessoas_observacoes: texto(f.grupo_pessoas_observacoes, 800), como_soube: texto(f.como_soube, 80), como_soube_dia_whatsapp: texto(f.como_soube_dia_whatsapp, 30), indicado_por: texto(f.indicado_por, 100),
    maior_idade: 'Sim', aceite_lgpd: 'Sim', aceite_desistencia: 'Sim', teste: teste ? 'Sim' : '',
  }
  // Quem vai receber uma transferência escolhe as parcelas depois, só do que faltar
  const parcelas = forma === 'Transferência' ? [] : linhasParcelas(ins, dividir(total, n), n === 1 ? [hoje()] : vencimentos(n, diaV))
  await gravacao(d).novas('Inscrições', [ins]).novas('Parcelas', parcelas).novas('Histórico', [nota(ins, teste ? 'Inscrição de teste' : 'Inscrição feita', `${forma}, ${n} vez(es)`, 'Pelo site')]).grava()
  return ins
}

/* Área de quem se inscreveu: só o primeiro nome, nenhum contato */
export async function entrar(doc, equipe = false) {
  const d = await ler(), c = documento(doc), ins = (equipe && posicao(d) === 'Teste' && acharInscricao(c, d, true)) || acharInscricao(c, d)
  if (!ins) throw new Erro(404, 'Não achei inscrição com esse documento. Confira os números.')
  return { ins, d }
}
export async function area(id) { const d = await ler(); return resumoArea(porId(d, id), d) }
export function resumoArea(ins, d) {
  const s = situacaoDe(ins, d), id = ins.id_inscricao
  const outra = x => primeiroNome(d.inscricoes.find(i => i.id_inscricao === x)?.nome)
  return {
    teste: ehTeste(ins), nome: primeiroNome(ins.nome), codigo: id, situacao: s.situacao, encerrada: s.encerrada, total: s.total, pago: s.pago, saldo: s.saldo, disponivel: s.disponivel,
    gratuidade: s.gratuidade, estrangeiro: ins.documento_tipo === 'Passaporte', proxima: s.proxima,
    parcelas: s.parcelas.map(p => ({ ...p, vencimento: dataISO(p.vencimento) })), maximo_parcelas: maximoDe(ins, s),
    pode_refazer: !s.encerrada && s.saldo > 0 && !s.parcelas.some(p => p.falta > 0),
    pagamentos: s.pagamentos.map(p => ({ em: dataISO(p.pago_em), forma: p.forma, valor: centavos(p.credito) })),
    recebidas: s.entrou.map(t => ({ em: dataISO(t.concluida_em), de: outra(t.de_id), valor: centavos(t.valor) })),
    enviadas: d.transferencias.filter(t => t.de_id === id).map(t => ({ id: t.id_transferencia, em: dataISO(t.data_hora), valor: centavos(t.valor), tipo: t.tipo, situacao: t.situacao })),
    esperando: paraReceber(ins, d).map(t => ({ id: t.id_transferencia, de: outra(t.de_id), valor: centavos(t.valor), tipo: t.tipo })),
  }
}
// No teste, nenhuma parcela fica menor que R$ 1,00
const maximoDe = (ins, s) => (ehTeste(ins) ? Math.max(1, Math.min(maximoPix(), Math.floor(s.saldo / REAL))) : maximoPix())
const paraReceber = (ins, d) => d.transferencias.filter(t => t.situacao === 'Aguardando aceite' && ehTeste(d.inscricoes.find(i => i.id_inscricao === t.de_id)) === ehTeste(ins) && (t.para_id ? t.para_id === ins.id_inscricao : String(t.para_documento) === String(ins.documento_numero)))

/* Quem recebeu parte por transferência divide o resto. O que já entrou vira a parcela 1, paga. */
export async function refazerParcelas(id, n, diaV) {
  const d = await ler(), ins = porId(d, id), s = situacaoDe(ins, d)
  semTeste(ins, d)
  if (s.encerrada || !s.saldo) throw new Erro(409, 'Não há nada a dividir.')
  if (s.parcelas.some(p => p.falta > 0)) throw new Erro(409, 'Você já tem parcelas em aberto.')
  if (!Number.isInteger(n) || n < 1 || n > maximoDe(ins, s) || (n > 1 && !regra.dias_vencimento.includes(diaV))) throw new Erro(422, 'Escolha as parcelas e o dia.')
  const g = gravacao(d)
  for (const p of d.parcelas.filter(p => p.id_inscricao === id && p.cancelada !== 'Sim')) g.muda('Parcelas', p._linha, { cancelada: 'Sim' })
  const dias = n === 1 ? [hoje()] : vencimentos(n, diaV)
  const linhas = s.pago ? [...linhasParcelas(ins, [s.pago], [hoje()]), ...linhasParcelas(ins, dividir(s.saldo, n), dias, 2)] : linhasParcelas(ins, dividir(s.saldo, n), dias)
  linhas.forEach(l => (l.total_parcelas = linhas.length))
  g.muda('Inscrições', ins._linha, { forma_pagamento: 'PIX', numero_parcelas: n, dia_vencimento: n > 1 ? diaV : '' })
  await g.novas('Parcelas', linhas).novas('Histórico', [nota(ins, 'Dividiu o que faltava', `${n} vez(es)`, 'Pela própria pessoa')]).grava()
}

/* Pagamento */
function cpfDeQuemPaga(ins, cpf) {
  const c = digitos(cpf) || (ins.documento_tipo === 'CPF' ? String(ins.documento_numero) : '')
  if (!cpfValido(c)) throw new Erro(422, 'O PagBank exige o CPF de quem paga. Confira os números.', { campos: { cpf_pagador: 'CPF de quem paga.' } })
  return c
}
const pedido = (ins, x) => ({ data_hora: serial(), id_inscricao: ins.id_inscricao, nome: ins.nome, situacao: 'Aguardando', ...x })
const traduzir = e => {
  if (!e.pagbank) throw e
  console.error(e.message)
  if (e.pagbank < 500 && e.campos?.some(c => /tax_id|email|phone|name/.test(c))) throw new Erro(422, 'O PagBank não aceitou os dados de quem paga. Confira o CPF ou fale com a equipe.')
  throw new Erro(502, 'O PagBank não respondeu como esperado. Tente de novo em alguns minutos.')
}

export async function pagarPix(id, { tudo, cpf_pagador }) {
  const d = await ler(), ins = porId(d, id), s = situacaoDe(ins, d)
  semTeste(ins, d)
  if (s.encerrada || !s.saldo) throw new Erro(409, 'Não há nada a pagar nesta inscrição.')
  if (!tudo && !s.proxima) throw new Erro(409, 'Escolha primeiro em quantas vezes quer pagar.')
  const credito = tudo ? s.saldo : s.proxima.falta, parcela = tudo ? 0 : s.proxima.numero
  const vence = new Date(Date.now() + 24 * 3600e3)
  const p = await pag.criarPix({ ins, cpf: cpfDeQuemPaga(ins, cpf_pagador), credito, parcela, vence }).catch(traduzir)
  await gravacao(d).novas('Pedidos', [pedido(ins, { referencia: p.referencia, order_id: p.pedido.id, forma: 'PIX', parcela_pedida: parcela, credito: reais(credito), valor_cobrado: reais(credito), taxa_prevista: p.taxa === null ? '' : reais(p.taxa), vence_em: serial(vence) })]).grava()
  return { pedido: p.pedido.id, texto: p.texto, imagem: p.imagem, valor: credito, parcela, vence: vence.toISOString() }
}

const bin = v => { const b = digitos(v).slice(0, 6); if (b.length < 6) throw new Erro(422, 'Confira o número do cartão.'); return b }
export async function opcoesCartao(id, numero) {
  const d = await ler(), s = situacaoDe(porId(d, id), d)
  semTeste(porId(d, id), d)
  if (!s.saldo) throw new Erro(409, 'Não há nada a pagar nesta inscrição.')
  const o = await pag.planosCartao(s.saldo, bin(numero)).catch(traduzir)
  return { bandeira: o.bandeira, planos: o.planos.map(({ parcelas, valor_parcela, total }) => ({ parcelas, valor_parcela, total })), chave: await pag.chavePublica().catch(traduzir) }
}
export async function pagarCartao(id, f) {
  const d = await ler(), ins = porId(d, id), s = situacaoDe(ins, d)
  semTeste(ins, d)
  if (s.encerrada || !s.saldo) throw new Erro(409, 'Não há nada a pagar nesta inscrição.')
  if (typeof f.cifrado !== 'string' || f.cifrado.length < 50) throw new Erro(422, 'Confira os dados do cartão.')
  const cpf = cpfDeQuemPaga(ins, f.cpf_pagador)
  const { planos } = await pag.planosCartao(s.saldo, bin(f.bin)).catch(traduzir)
  const plano = planos.find(p => p.parcelas === Number(f.parcelas))
  if (!plano) throw new Erro(422, 'Escolha as parcelas do cartão.')
  if (plano.total !== Number(f.total_visto)) throw new Erro(409, 'O valor mudou. Confira as opções de novo.', { recarregar: true })
  const p = await pag.pagarCartao({ ins, cpf, titular: texto(f.titular, 60) || ins.nome, cifrado: f.cifrado, credito: s.saldo, plano }).catch(e => {
    if (e instanceof Erro || (e.pagbank && e.pagbank < 500)) return traduzir(e)
    console.error('cartão sem resposta:', id, e.message) // pode ter cobrado: a pessoa não deve repetir
    throw new Erro(502, 'O PagBank demorou a responder e não sabemos se a cobrança passou. Não pague de novo agora: veja em Minha inscrição daqui a alguns minutos ou fale com a equipe.')
  })
  const c = p.pedido.charges?.[0]
  const anotar = () => gravacao(d).novas('Pedidos', [pedido(ins, { referencia: p.referencia, order_id: p.pedido.id, forma: 'Cartão', parcela_pedida: 0, credito: reais(s.saldo), valor_cobrado: reais(plano.total), juros_comprador: reais(plano.juros?.total || 0),
    parcelas_cartao: plano.parcelas, taxa_prevista: plano.taxa === null ? '' : reais(plano.taxa), situacao: c?.status === 'DECLINED' ? 'Recusado' : 'Aguardando' })]).grava()
  if (c?.status === 'DECLINED') { await anotar().catch(() => {}); throw new Erro(402, 'O cartão não foi aprovado e nada foi cobrado. Tente outro cartão ou use o PIX.') }
  // Daqui em diante o cartão já foi cobrado. Se a planilha falhar, o aviso do PagBank completa o registro depois.
  try {
    await anotar()
    if (c?.status === 'PAID' && !await esperarAviso(p.pedido)) await darBaixa(p.pedido)
    return { pedido: p.pedido.id, pago: c?.status === 'PAID', ...(c?.status === 'PAID' && { area: await area(id) }) }
  } catch (e) { console.error('cobrado e ainda sem registro:', p.pedido.id, e.message); return { pedido: p.pedido.id, pago: false } }
}

/* Baixa: só com a resposta do próprio PagBank. Repetir a chamada não repete o pagamento. */
export async function conferirPedido(orderId, naTela) {
  if (!/^ORDE_[A-Za-z0-9-]{10,60}$/.test(orderId || '')) throw new Erro(400, 'Pedido desconhecido.')
  const o = await pag.consultar(orderId)
  const pagas = (o.charges || []).filter(c => c.status === 'PAID' || c.amount?.summary?.refunded > 0)
  if (pagas.length && !(naTela && await esperarAviso(o))) await darBaixa(o)
  return { pago: (o.charges || []).some(c => c.status === 'PAID'), recusado: (o.charges || []).some(c => c.status === 'DECLINED'), id: pag.inscricaoDaReferencia(o.reference_id), pedido: o }
}

// O aviso do PagBank chega segundos depois do pagamento. A tela dá a vez a ele e só registra se ele não vier, para não gravar em dobro.
export const vez = { ate: 7000, passo: 1500 }
async function esperarAviso(o) {
  const c = (o.charges || []).find(c => c.status === 'PAID'), agora = Date.now()
  const fim = Math.min(agora, Date.parse(c?.paid_at) || agora) + vez.ate
  for (;;) {
    if ((await ler()).pagamentos.some(p => p.id_pagamento === c?.id)) return true
    if (Date.now() + vez.passo > fim) return false
    await new Promise(r => setTimeout(r, vez.passo))
  }
}

const quando = t => (t ? serial(new Date(t)) : '')
export async function darBaixa(o) {
  const id = pag.inscricaoDaReferencia(o.reference_id), combinado = pag.creditoDoPedido(o)
  if (!id || !combinado) return false
  const d = await ler('Pedidos'), ins = d.inscricoes.find(i => i.id_inscricao === id)
  if (!ins) throw new Error('Pagamento de inscrição que não está na planilha: ' + id)
  const ped = d.pedidos.find(p => p.order_id === o.id)
  const novas = []
  for (const c of o.charges || []) {
    const m = c.payment_method || {}, valor = c.amount?.value || 0, bruta = c.payment_response?.raw_data || {}
    const quem = m.pix?.holder || m.card?.holder || {}, juros = c.amount?.fees?.buyer?.interest?.total || 0
    const taxa = ped?.taxa_prevista === '' || !ped ? '' : ped.taxa_prevista
    const comum = { teste: ins.teste, id_inscricao: id, nome: ins.nome, forma: m.type === 'PIX' ? 'PIX' : 'Cartão', order_id: o.id, charge_id: c.id, referencia_pedido: o.reference_id, registrado_em: serial(), registrado_por: 'PagBank', criado_em: quando(c.created_at),
      situacao_pagbank: c.status, codigo_resposta: c.payment_response?.code, mensagem_resposta: c.payment_response?.message, referencia_pagbank: c.payment_response?.reference, parcelas_cartao: m.installments || '', bandeira: m.card?.brand,
      cartao_final: m.card?.last_digits, pagador_nome: quem.name, pagador_documento: quem.tax_id, autorizacao: bruta.authorization_code, nsu: bruta.nsu, pix_end_to_end: m.pix?.end_to_end_id, pix_notificacao: m.pix?.notification_id }
    const existe = k => d.pagamentos.some(p => p.id_pagamento === k)
    if ((c.status === 'PAID' || c.amount?.summary?.refunded > 0) && !existe(c.id)) novas.push({ ...comum, id_pagamento: c.id, pago_em: quando(c.paid_at) || serial(), parcela_pedida: combinado.parcela || '', credito: reais(Math.min(combinado.credito, valor)), valor_cobrado: reais(valor), juros_comprador: reais(juros),
      taxa_prevista: taxa, liquido_previsto: taxa === '' ? '' : Math.round((reais(valor) - reais(juros) - taxa) * 100) / 100 })
    // Devolução ou contestação: entra como linha negativa, e o pagamento original fica
    const devolvido = c.amount?.summary?.refunded || 0, chave = `${c.id}/devolvido-${devolvido}`
    if (devolvido && !existe(chave)) {
      const antes = d.pagamentos.filter(p => p.charge_id === c.id && p.forma === 'Devolução')
      const cobrado = devolvido + antes.reduce((s, p) => s + centavos(p.valor_cobrado), 0)
      const credito = Math.round(combinado.credito * devolvido / valor) + antes.reduce((s, p) => s + centavos(p.credito), 0)
      if (cobrado > 0) novas.push({ ...comum, forma: 'Devolução', id_pagamento: chave, pago_em: serial(), credito: -reais(credito), valor_cobrado: -reais(cobrado), observacao: 'Devolvido pelo PagBank' })
    }
  }
  if (!novas.length) return false
  const g = gravacao(d).novas('Pagamentos', novas).novas('Histórico', novas.map(p => nota(ins, p.forma === 'Devolução' ? 'Devolução' : 'Pagamento', `${p.forma} ${R$(centavos(p.credito))}`, 'PagBank')))
  if (ped) g.muda('Pedidos', ped._linha, { situacao: novas.at(-1).forma === 'Devolução' ? 'Devolvido' : 'Pago', conferido_em: serial() })
  await g.grava()
  await tirarRepetidos(novas.map(p => p.id_pagamento))
  return true
}

// O aviso do PagBank e a tela da pessoa podem chegar no mesmo segundo: a linha repetida fica à vista, valendo zero
async function tirarRepetidos(ids) {
  const d = await ler(), g = gravacao(d)
  for (const k of ids) for (const p of d.pagamentos.filter(p => p.id_pagamento === k).slice(1))
    if (centavos(p.credito)) g.muda('Pagamentos', p._linha, { credito: 0, valor_cobrado: 0, juros_comprador: 0, taxa_prevista: 0, liquido_previsto: 0, observacao: 'Registro repetido, não conta' })
  await g.grava()
}

/* Transferências. O dinheiro só muda de pessoa quando a linha fica Concluída. */
export async function transferir(id, f, papel) {
  const d = await ler(), de = porId(d, id), s = situacaoDe(de, d)
  if (!papel) semTeste(de, d)
  const tipo = f.tipo === 'Só o valor' ? 'Só o valor' : 'Vaga e valor'
  if (tipo === 'Vaga e valor' && s.presas.length) throw new Erro(409, 'Já existe uma transferência esperando. Cancele a outra antes.')
  const valor = tipo === 'Vaga e valor' ? s.pago : Math.round(Number(f.valor))
  const doc = documento(f.para_documento), para = acharInscricao(doc, d, ehTeste(de))
  const erros = {}
  if (!(valor > 0) || !Number.isInteger(valor)) erros.valor = 'Não há valor pago para transferir.'
  else if (valor > s.disponivel) erros.valor = `Você pode transferir até ${R$(s.disponivel)}.`
  if (!(cpfValido(doc) || (/[A-Z]/.test(doc) && doc.length >= 5))) erros.para_documento = 'Confira o CPF ou passaporte de quem vai receber.'
  if (doc === String(de.documento_numero)) erros.para_documento = 'Escolha outra pessoa.'
  if (Object.keys(erros).length) throw new Erro(422, 'Confira os campos marcados.', { campos: erros })
  const t = { id_transferencia: codigo('TRA', 7), data_hora: serial(), de_id: id, de_nome: de.nome, para_id: '', para_nome: '', para_documento: doc, tipo, valor: reais(valor), gratuidade: sim(s.gratuidade), feita_por: papel || 'Própria pessoa', observacao: texto(f.observacao, 300),
    situacao: s.gratuidade && !papel ? 'Aguardando aval' : 'Aguardando aceite' }
  if (s.gratuidade && papel) Object.assign(t, { aval_de: papel, data_aval: serial() })
  if (para && !situacaoDe(para, d).encerrada) Object.assign(t, { para_id: para.id_inscricao, para_nome: para.nome })
  if (papel) { // a equipe conclui na hora
    if (!t.para_id) throw new Erro(409, 'Quem vai receber ainda não fez a inscrição.')
    caber(para, valor, d); t.situacao = 'Concluída'; t.concluida_em = serial()
  }
  await gravacao(d).novas('Transferências', [t]).novas('Histórico', [nota(de, papel ? 'Transferiu' : 'Pediu transferência', `${tipo}, ${R$(valor)}, ${t.id_transferencia}`, t.feita_por)]).grava()
  return { situacao: t.situacao, id: t.id_transferencia }
}
function caber(para, valor, d) {
  const p = situacaoDe(para, d)
  if (p.encerrada) throw new Erro(409, 'A inscrição de quem recebe está encerrada.')
  if (valor > p.saldo) throw new Erro(409, 'O valor passa do que falta nesta inscrição. Fale com a equipe.')
}

export async function responderTransferencia(id, idT, aceita) {
  const d = await ler(), ins = porId(d, id), t = paraReceber(ins, d).find(t => t.id_transferencia === idT)
  if (!t) throw new Erro(404, 'Essa transferência não está mais esperando.')
  const de = porId(d, t.de_id), quem = situacaoDe(de, d)
  // Se quem doa pagou mais uma parcela durante a espera, ela vai junto com a vaga
  const valor = t.tipo === 'Vaga e valor' ? quem.pago : centavos(t.valor)
  if (aceita) {
    caber(ins, valor, d)
    if (quem.gratuidade && t.gratuidade !== 'Sim') throw new Erro(409, 'Esta transferência agora inclui gratuidade e precisa do aval da equipe. Quem está doando deve cancelar e pedir de novo.')
    if (quem.pago < valor || !(valor > 0)) throw new Erro(409, 'O valor não está mais disponível. Fale com a equipe.')
  }
  await gravacao(d).muda('Transferências', t._linha, aceita ? { situacao: 'Concluída', valor: reais(valor), para_id: id, para_nome: ins.nome, concluida_em: serial() } : { situacao: 'Recusada', para_id: id, para_nome: ins.nome })
    .novas('Histórico', [nota(ins, aceita ? 'Recebeu transferência' : 'Recusou transferência', `${R$(valor)}, ${idT}`, 'Pela própria pessoa'), nota(de, aceita ? 'Transferência concluída' : 'Transferência recusada', `${R$(valor)}, ${idT}`, 'Por quem recebe')]).grava()
}
export async function cancelarTransferencia(id, idT) {
  const d = await ler(), t = d.transferencias.find(t => t.id_transferencia === idT && t.de_id === id && ['Aguardando aval', 'Aguardando aceite'].includes(t.situacao))
  if (!t) throw new Erro(404, 'Essa transferência não está mais esperando.')
  await gravacao(d).muda('Transferências', t._linha, { situacao: 'Desfeita' }).novas('Histórico', [nota(porId(d, id), 'Cancelou o pedido de transferência', idT, 'Pela própria pessoa')]).grava()
}

/* Administração */
export async function painel() {
  const d = await ler('Pedidos', 'Histórico')
  const pessoas = d.inscricoes.map(i => { const s = situacaoDe(i, d); return { id: i.id_inscricao, nome: i.nome, documento: String(i.documento_numero), telefone: `${i.cod_pais} ${i.telefone}`, situacao: s.situacao, total: s.total, pago: s.pago, saldo: s.saldo, em: dataISO(i.data_inscricao), forma: i.forma_pagamento,
    atrasadas: s.parcelas.filter(p => p.situacao === 'Atrasada').length, atrasado: s.parcelas.filter(p => p.situacao === 'Atrasada').reduce((a, p) => a + p.falta, 0), aberto: s.parcelas.filter(p => p.situacao !== 'Encerrada').reduce((a, p) => a + p.falta, 0), teste: ehTeste(i) } })
  const repetido = new Set()
  const pagamentos = d.pagamentos.filter(p => !p.id_pagamento || (!repetido.has(p.id_pagamento) && repetido.add(p.id_pagamento)))
    .map(p => ({ em: dataISO(p.pago_em), id: p.id_inscricao, nome: p.nome, forma: p.forma, credito: centavos(p.credito), cobrado: centavos(p.valor_cobrado), juros: centavos(p.juros_comprador), taxa: p.taxa_prevista === '' ? null : centavos(p.taxa_prevista), bandeira: p.bandeira, vezes: p.parcelas_cartao, charge: p.charge_id, e2e: p.pix_end_to_end, por: p.registrado_por, obs: p.observacao, teste: p.teste === 'Sim' }))
  return { pessoas, pagamentos, posicao: posicao(d), chave: { em: dataISO(ajuste(d, 'inscricoes')?.alterado_em), por: ajuste(d, 'inscricoes')?.alterado_por || '' }, teste: ultimoTeste(d),
    transferencias: d.transferencias.map(t => ({ id: t.id_transferencia, em: dataISO(t.data_hora), de: t.de_nome, para: t.para_nome || t.para_documento, tipo: t.tipo, valor: centavos(t.valor), situacao: t.situacao, gratuidade: t.gratuidade === 'Sim', por: t.feita_por, aval: t.aval_de })).reverse(),
    historico: d.historico.slice(-400).reverse().map(h => ({ em: doSerial(h.data_hora)?.toISOString().slice(0, 16) || '', id: h.id_inscricao, nome: h.nome, acao: h.acao, detalhes: h.detalhes, por: h.feito_por })),
    conferir: conferencia(d, pessoas), pedidos_abertos: d.pedidos.filter(p => p.situacao === 'Aguardando').length, extrato_ligado: pag.temExtrato(), limite: regra.limite }
}
function conferencia(d, pessoas) {
  const ids = new Set(d.inscricoes.map(i => i.id_inscricao)), l = []
  const ver = (msg, itens) => itens.length && l.push({ msg, itens: itens.slice(0, 20) })
  ver('Transferiu mais do que pagou', pessoas.filter(p => p.pago < 0).map(p => p.nome))
  ver('Recebeu mais do que o valor da inscrição', pessoas.filter(p => p.pago > p.total).map(p => p.nome))
  ver('Passou a vaga e depois entrou outro pagamento', pessoas.filter(p => p.pago > 0 && p.situacao !== 'Cancelada' && d.transferencias.some(t => t.de_id === p.id && t.situacao === 'Concluída' && t.tipo === 'Vaga e valor')).map(p => p.nome))
  ver('Pagamento sem inscrição', d.pagamentos.filter(p => !ids.has(p.id_inscricao)).map(p => p.nome || p.id_pagamento || 'linha ' + p._linha))
  ver('Transferência concluída para inscrição que não existe', d.transferencias.filter(t => t.situacao === 'Concluída' && (!ids.has(t.de_id) || !ids.has(t.para_id))).map(t => t.id_transferencia || 'linha ' + t._linha))
  const ativos = pessoas.filter(p => !p.teste && p.situacao !== 'Transferida' && p.situacao !== 'Cancelada').map(p => p.documento)
  ver('Mesmo documento em duas inscrições abertas', [...new Set(ativos.filter((x, i) => ativos.indexOf(x) !== i))])
  const entrou = d.pagamentos.reduce((s, p) => s + centavos(p.credito), 0), nasPessoas = pessoas.reduce((s, p) => s + p.pago, 0)
  if (entrou !== nasPessoas) l.push({ msg: `O que entrou (${R$(entrou)}) não bate com a soma das pessoas (${R$(nasPessoas)})`, itens: [] })
  return l
}

// Cada engrenagem do último teste, na ordem em que o dinheiro anda
function ultimoTeste(d) {
  const ins = d.inscricoes.findLast(i => ehTeste(i) && d.pedidos.some(p => p.id_inscricao === i.id_inscricao)) || d.inscricoes.findLast(ehTeste)
  if (!ins) return null
  const id = ins.id_inscricao, peds = d.pedidos.filter(p => p.id_inscricao === id), s = situacaoDe(ins, d)
  const pg = s.pagamentos.find(p => p.order_id), ped = pg ? peds.find(p => p.order_id === pg.order_id) : peds.at(-1)
  return { id, nome: ins.nome, passos: [
    ['Inscrição gravada na planilha', true],
    ['Cobrança criada no PagBank', Boolean(ped)],
    ['Pagamento confirmado pelo PagBank', Boolean(pg)],
    ['Aviso automático do PagBank chegou ao site', Boolean(ped?.aviso_em)],
    ['Vaga confirmada e parcela baixada', s.pago > 0 && (!s.parcelas.length || s.parcelas[0].falta === 0)],
    ['Valor e taxa registrados', Boolean(pg) && centavos(pg.credito) === centavos(ped?.credito) && pg.taxa_prevista !== ''],
  ].map(([nome, ok]) => ({ nome, ok })) }
}

/* A chave das inscrições */
function anotarAjuste(g, d, chave, valor, por) {
  const c = ajuste(d, chave), v = { valor, alterado_em: serial(), alterado_por: por }
  return c ? g.muda('Configuração', c._linha, v) : g.novas('Configuração', [{ chave, ...v }])
}
export async function mudarPosicao(papel, nova) {
  if (papel !== 'Inscrições') throw new Erro(403, 'Só o encargo de Inscrições mexe nesta chave.')
  if (!POSICOES.includes(nova)) throw new Erro(422, 'Escolha uma posição.')
  if (nova === 'Ligadas') await pag.chavePublicaAoVivo().catch(() => { throw new Erro(409, 'O PagBank não respondeu. As inscrições não foram ligadas. Confira as ligações e tente de novo.') })
  const d = await ler()
  await anotarAjuste(gravacao(d), d, 'inscricoes', nova, papel).novas('Histórico', [nota(null, 'Chave das inscrições', nova, papel)]).grava()
}
let ultima = null
export async function situacaoPublica() {
  try { const d = await ler(); ultima = { inscricoes: posicao(d) === 'Ligadas', area: d.inscricoes.some(i => !ehTeste(i)) } } catch (e) { console.error('situação:', e.message) }
  return ultima || { inscricoes: false, area: false } // sem resposta, fica desligado
}
export const posicaoAgora = async () => posicao(await ler())
export const anotarRotina = async () => { const d = await ler(); await anotarAjuste(gravacao(d), d, 'conferencia_diaria', 'Feita', 'Site').grava() }

// Confere cada ligação de verdade: grava na planilha e pergunta ao PagBank
export async function conferirLigacoes(papel) {
  const l = [], tenta = async (nome, fn, opcional) => { try { l.push({ nome, ok: true, detalhe: await fn() }) } catch (e) { console.error(nome, e.message); l.push({ nome, ok: false, opcional, detalhe: e instanceof Erro ? e.message : texto(e.message, 160) }) } }
  let d
  await tenta('Planilha: ler e gravar', async () => {
    try { d = await ler('Pedidos', 'Histórico', 'Extrato PagBank'); await anotarAjuste(gravacao(d), d, 'ultima_conferencia', 'Funcionou', papel).grava() } catch (e) { const o = orientar(e); if (o) { console.error(e.message); throw new Erro(503, o) } throw e }
    return 'Todas as abas e colunas no lugar.'
  })
  await tenta('PagBank: conta ligada', async () => { await pag.chavePublicaAoVivo(); return oficial() ? 'Conta de verdade.' : 'Conta de teste.' })
  await tenta('PagBank: taxa do PIX', async () => { const t = await pag.taxaPix(TOTAL); if (t === null) throw new Erro(502, 'O PagBank não informou a taxa. O pagamento funciona, só a previsão da taxa fica vazia.'); return `${R$(t)} em um PIX de ${R$(TOTAL)}.` }, true)
  await tenta('Conferência diária', async () => { if (!process.env.CRON_SECRET) throw new Erro(503, 'Falta a variável CRON_SECRET na Vercel.'); const c = d && ajuste(d, 'conferencia_diaria'); return c ? `Última em ${dataISO(c.alterado_em).split('-').reverse().join('/')}.` : 'Configurada. Roda todo dia pela manhã.' })
  await tenta('Extrato oficial do PagBank', async () => { if (!pag.temExtrato()) throw new Erro(503, 'Espera a credencial que o PagBank fornece. Não impede as inscrições.'); return 'Credencial configurada.' }, true)
  return l
}
export async function anotarAviso(orderId) {
  const d = await ler('Pedidos'), p = d.pedidos.find(p => p.order_id === orderId)
  if (p && !p.aviso_em) await gravacao(d).muda('Pedidos', p._linha, { aviso_em: serial() }).grava()
}

export async function pagamentoManual(papel, f) {
  const d = await ler(), ins = porId(d, f.id), formas = ['PIX direto', 'Dinheiro', 'Gratuidade', 'Devolução']
  const s = situacaoDe(ins, d), valor = Math.round(Number(f.valor))
  if (!formas.includes(f.forma) || !(valor > 0)) throw new Erro(422, 'Escolha a forma e o valor.')
  if (f.forma !== 'Devolução' && valor > s.saldo) throw new Erro(422, `Falta só ${R$(s.saldo)} nesta inscrição.`)
  if (f.forma === 'Devolução' && valor > s.disponivel) throw new Erro(422, `Dá para devolver até ${R$(s.disponivel)}.`)
  if (!texto(f.observacao)) throw new Erro(422, 'Escreva de onde veio, para o registro ficar completo.')
  const v = f.forma === 'Devolução' ? -valor : valor
  await gravacao(d).novas('Pagamentos', [{ teste: ins.teste, id_pagamento: codigo('MAN', 8), pago_em: /^\d{4}-\d\d-\d\d$/.test(f.data || '') ? serial(new Date(f.data + 'T12:00:00-03:00')) : serial(), id_inscricao: ins.id_inscricao, nome: ins.nome, forma: f.forma, credito: reais(v), valor_cobrado: f.forma === 'Gratuidade' ? 0 : reais(v), registrado_em: serial(), registrado_por: papel, observacao: texto(f.observacao, 300) }])
    .novas('Histórico', [nota(ins, 'Registro manual', `${f.forma} ${R$(valor)}. ${texto(f.observacao, 300)}`, papel)]).grava()
}
export async function decidirTransferencia(papel, idT, acao) {
  const d = await ler(), t = d.transferencias.find(t => t.id_transferencia === idT)
  if (!t) throw new Erro(404, 'Não achei essa transferência.')
  const g = gravacao(d), de = porId(d, t.de_id)
  if (acao === 'aval' && t.situacao === 'Aguardando aval') g.muda('Transferências', t._linha, { situacao: 'Aguardando aceite', aval_de: papel, data_aval: serial() })
  else if (acao === 'desfazer' && ['Aguardando aval', 'Aguardando aceite', 'Concluída'].includes(t.situacao)) {
    if (t.situacao === 'Concluída' && situacaoDe(porId(d, t.para_id), d).disponivel < centavos(t.valor)) throw new Erro(409, 'Quem recebeu já passou esse valor adiante. Desfaça primeiro a outra transferência.')
    g.muda('Transferências', t._linha, { situacao: 'Desfeita' })
  } else throw new Erro(409, 'Essa transferência já mudou. Atualize a página.')
  await g.novas('Histórico', [nota(de, acao === 'aval' ? 'Aval de gratuidade' : 'Transferência desfeita', idT, papel)]).grava()
}
export async function mudarInscricao(papel, id, acao, motivo) {
  const d = await ler(), ins = porId(d, id), g = gravacao(d)
  if (acao === 'cancelar') { if (!texto(motivo)) throw new Erro(422, 'Escreva o motivo.'); g.muda('Inscrições', ins._linha, { situacao_manual: 'Cancelada' }) }
  else if (acao === 'reativar') g.muda('Inscrições', ins._linha, { situacao_manual: '' })
  else throw new Erro(400, 'Não entendi o pedido.')
  await g.novas('Histórico', [nota(ins, { cancelar: 'Cancelada', reativar: 'Reativada' }[acao], texto(motivo, 300), papel)]).grava()
}

// Procura no PagBank os pedidos sem resposta. Pega o que um aviso perdido deixaria para trás.
export async function conferirAbertos(maximo = 25) {
  const d = await ler('Pedidos'), g = gravacao(d), r = { vistos: 0, pagos: 0, vencidos: 0, falhas: 0 }
  const abertos = d.pedidos.filter(p => p.situacao === 'Aguardando').sort((a, b) => (a.conferido_em || 0) - (b.conferido_em || 0))
  for (const p of abertos.slice(0, maximo)) {
    r.vistos++
    try {
      const x = await conferirPedido(p.order_id)
      if (x.pago) { r.pagos++; continue }
      const venceu = x.recusado || (p.vence_em && p.vence_em < serial() - 1)
      if (venceu) r.vencidos++
      g.muda('Pedidos', p._linha, { conferido_em: serial(), ...(venceu && { situacao: x.recusado ? 'Recusado' : 'Não pago' }) })
    } catch (e) { r.falhas++; console.error('conferência:', e.message) }
  }
  await g.grava()
  return { ...r, restam: Math.max(0, abertos.length - maximo) }
}

const FINAIS = ['transactional', 'financial', 'cashouts']
export async function importarExtrato(dia) {
  const d = await ler('Extrato PagBank'), temos = new Set(d.extrato.map(x => x.chave)), novas = []
  for (const tipo of FINAIS) {
    const l = await pag.extratoDoDia(tipo, dia)
    if (l === null) return { pronto: false, novas: 0 }
    for (const x of l) {
      const chave = `${tipo}:${x.movimento_api_codigo || x.codigo_cashout}:${x.parcela || ''}`
      if (temos.has(chave)) continue
      temos.add(chave)
      const uuid = c => String(c || '').replace(/^CHAR_|-/g, '').toUpperCase()
      const pg = d.pagamentos.find(p => p.charge_id && uuid(p.charge_id) === uuid(x.codigo_transacao)) || d.pagamentos.find(p => p.referencia_pedido && p.referencia_pedido === x.codigo_venda)
      novas.push({ ...x, chave, dia: Math.floor(serial(new Date(dia + 'T12:00:00-03:00'))), extrato: { transactional: 'Vendas', financial: 'Recebimentos', cashouts: 'Saques' }[tipo], id_inscricao: pg?.id_inscricao || pag.inscricaoDaReferencia(x.codigo_venda), charge_id: pg?.charge_id, completo: JSON.stringify(x) })
    }
  }
  await gravacao(d).novas('Extrato PagBank', novas).grava()
  return { pronto: true, novas: novas.length }
}
