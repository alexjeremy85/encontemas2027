import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import * as sim from './simuladores.mjs'
sim.ambiente(); sim.ligar()
const { cpfValido, dividir, vencimentos, maximoPix, dataBR, serial, situacaoDe } = await import('../servidor/regras.mjs')
const { valorNoCartao } = await import('../servidor/pagbank.mjs')
const rotas = Object.fromEntries(await Promise.all(['inscricao', 'area', 'pagar', 'admin'].map(async n => [n, (await import(`../api/${n}.js`)).POST])))
const { POST: avisar } = await import('../api/aviso-pagbank.js')
const { GET: situacao } = await import('../api/situacao.js')
const { GET: rotina } = await import('../api/rotina.js')
const { ler } = await import('../servidor/planilha.mjs')
const { vez } = await import('../servidor/registro.mjs')
Object.assign(vez, { ate: 0, passo: 5 })

let n = 0, biscoito = ''
const chamar = async (rota, corpo, cab = {}) => {
  const r = await rotas[rota](new Request('http://localhost/api/' + rota, { method: 'POST', body: JSON.stringify(corpo), headers: { 'x-real-ip': '10.0.0.' + n++, ...cab } }))
  return { status: r.status, cookie: r.headers.get('set-cookie'), ...await r.json() }
}
const ficha = (k, x = {}) => ({ nome: `Pessoa Teste ${k}`, documento_tipo: 'CPF', documento: sim.CPF(k), email: `p${k}@exemplo.com`, cod_pais: '55', telefone: '11999990000', cidade_pais: 'São Paulo', como_soube: 'WhatsApp', maior_idade: true, aceite_lgpd: true, aceite_desistencia: true, forma: 'PIX', parcelas: 1, ...x })
const novo = async (k, x) => { const r = await chamar('inscricao', ficha(k, x)); assert.equal(r.status, 200, JSON.stringify(r)); return r }
const pix = async (p, x = {}) => { const r = await chamar('pagar', { acao: 'pix', passe: p.passe, ...x }); assert.equal(r.status, 200, JSON.stringify(r)); return r }
const paga = async (p, x) => { const r = await pix(p, x); await avisar(sim.aviso(sim.pagarNoBanco(r.pedido))); return r }
const ver = async p => (await chamar('area', { acao: 'ver', passe: p.passe })).area
const equipe = async (corpo, encargo = 'Inscrições', senha = 'inscricoes-teste') => {
  if (!biscoito || encargo !== 'Inscrições') { const r = await chamar('admin', { acao: 'entrar', encargo, senha }); const c = r.cookie.split(';')[0]; if (encargo !== 'Inscrições') return chamar('admin', corpo, { cookie: c }); biscoito = c }
  return chamar('admin', corpo, { cookie: biscoito })
}
beforeEach(sim.zerar)

test('regras: CPF, divisão sem perder centavo, prazos', () => {
  assert.ok(cpfValido('529.982.247-25')); assert.ok(!cpfValido('529.982.247-24')); assert.ok(!cpfValido('11111111111'))
  assert.deepEqual(dividir(45000, 11), [...Array(10).fill(4091), 4090])
  for (let k = 1; k <= 11; k++) assert.equal(dividir(45000, k).reduce((a, b) => a + b), 45000)
  const jan = new Date('2027-01-07T15:00:00Z')
  assert.equal(maximoPix(jan), 11); assert.equal(maximoPix(new Date('2027-10-07T15:00:00Z')), 2); assert.equal(maximoPix(new Date('2027-12-01T15:00:00Z')), 1)
  assert.deepEqual([...vencimentos(11, 5, jan)].filter((_, i) => [0, 1, 10].includes(i)).map(dataBR), ['07/01/2027', '05/02/2027', '05/11/2027'])
  assert.equal(dataBR(vencimentos(2, 25, jan)[0]), '25/01/2027')
  assert.equal(dataBR(serial(new Date('2027-01-08T01:30:00Z'))), '07/01/2027') // 22h30 em São Paulo ainda é dia 7
  assert.equal(valorNoCartao(45000), 47406)
})

test('inscrição, PIX, aviso assinado e área', async () => {
  const p = await novo(1, { parcelas: 11, dia: 10, documento: '0' + sim.CPF(1).slice(1) === sim.CPF(1) ? sim.CPF(1) : sim.CPF(1) })
  assert.equal((await ver(p)).situacao, 'Aguardando pagamento')
  const q = await paga(p); assert.equal(q.valor, 4091)
  const a = await ver(p)
  assert.equal(a.situacao, 'Confirmada'); assert.equal(a.pago, 4091); assert.equal(a.parcelas[0].situacao, 'Paga'); assert.equal(a.proxima.numero, 2)
  assert.ok(!JSON.stringify(a).match(/@|99999|Teste 1/)) // sem contato nem nome completo
  const [pg] = sim.tabela('Pagamentos')
  assert.equal(pg.credito, 40.91); assert.equal(pg.taxa_prevista, .41); assert.equal(pg.liquido_previsto, 40.5); assert.ok(pg.pix_end_to_end && pg.referencia_pagbank && pg.charge_id && pg.order_id)
  assert.equal(sim.tabela('Pedidos')[0].situacao, 'Pago')
})

test('pagar fora de ordem ou duas vezes o mesmo QR não deixa buraco', async () => {
  const p = await novo(2, { parcelas: 10, dia: 5 })
  const a = await pix(p), b = await pix(p) // dois códigos da mesma parcela
  for (const x of [b, a]) await avisar(sim.aviso(sim.pagarNoBanco(x.pedido)))
  assert.deepEqual((await ver(p)).parcelas.map(x => x.situacao === 'Paga'), [true, true, ...Array(8).fill(false)])
  await paga(p, { tudo: true })
  const f = await ver(p); assert.equal(f.situacao, 'Quitada'); assert.equal(f.saldo, 0)
})

test('aviso repetido, simultâneo, falso ou com o PagBank fora do ar', async () => {
  const p = await novo(3), q = await pix(p), o = sim.pagarNoBanco(q.pedido)
  await Promise.all([avisar(sim.aviso(o)), avisar(sim.aviso(o)), chamar('pagar', { acao: 'conferir', passe: p.passe, pedido: q.pedido })])
  await avisar(sim.aviso(o))
  const a = await ver(p); assert.equal(a.pago, 45000); assert.equal(a.pagamentos.length, 1)
  assert.equal(sim.tabela('Pagamentos').reduce((s, x) => s + x.credito, 0), 450)
  // aviso inventado: o pedido não existe no PagBank
  const falso = { ...o, id: 'ORDE_00000000-0000-0000-0000-000000000000' }
  assert.equal((await avisar(sim.aviso(falso))).status, 200); assert.equal((await ver(p)).pago, 45000)
  // aviso de pedido que existe mas não foi pago, dizendo que foi
  const p2 = await novo(4), q2 = await pix(p2)
  await avisar(sim.aviso({ ...sim.banco.pedidos[q2.pedido], charges: o.charges })); assert.equal((await ver(p2)).pago, 0)
  const o2 = sim.pagarNoBanco(q2.pedido); sim.banco.falhar = 1
  assert.equal((await avisar(sim.aviso(o2))).status, 503) // o PagBank vai reenviar
  assert.equal((await avisar(sim.aviso(o2))).status, 200); assert.equal((await ver(p2)).pago, 45000)
})

test('tela e aviso ao mesmo tempo: uma linha só; sem aviso, a tela registra', async () => {
  Object.assign(vez, { ate: 400, passo: 20 })
  try {
    const p = await novo(7), q = await pix(p), o = sim.pagarNoBanco(q.pedido)
    const [r] = await Promise.all([chamar('pagar', { acao: 'conferir', passe: p.passe, pedido: q.pedido }), avisar(sim.aviso(o))]); assert.equal(r.pago, true); assert.equal(r.area.pago, 45000)
    assert.equal(sim.tabela('Pagamentos').length, 1); assert.equal(sim.tabela('Histórico').filter(h => h.acao === 'Pagamento').length, 1)
    const p2 = await novo(8), q2 = await pix(p2); sim.pagarNoBanco(q2.pedido)
    const r2 = await chamar('pagar', { acao: 'conferir', passe: p2.passe, pedido: q2.pedido }); assert.equal(r2.area.pago, 45000)
    assert.equal(sim.tabela('Pagamentos').length, 2)
  } finally { Object.assign(vez, { ate: 0, passo: 5 }) }
})

test('valor vem do servidor; pedido de outra pessoa não é aceito', async () => {
  const p = await novo(5), outra = await novo(6)
  const q = await pix(p, { valor: 100, credito: 1 }); assert.equal(q.valor, 45000)
  assert.equal((await chamar('pagar', { acao: 'conferir', passe: outra.passe, pedido: q.pedido })).status, 404)
  assert.equal((await chamar('area', { acao: 'ver', passe: p.passe.replace(/.$/, c => (c === 'A' ? 'B' : 'A')) })).status, 401)
  assert.equal((await chamar('admin', { acao: 'ver' }, { cookie: '__Host-equipe=' + p.passe })).status, 401)
})

test('cartão: taxas para quem paga, crédito inteiro na inscrição, recusa e devolução', async () => {
  const p = await novo(7, { forma: 'Cartão' }), o = await chamar('pagar', { acao: 'opcoes', passe: p.passe, bin: '4111 11' })
  assert.equal(o.planos.length, 12); assert.equal(o.planos[0].total, 47406); assert.equal(o.planos[1].total, 49900)
  const c = { acao: 'cartao', passe: p.passe, bin: '411111', parcelas: 2, total_visto: 49900, cifrado: 'x'.repeat(200), titular: 'Fulana' }
  assert.equal((await chamar('pagar', { ...c, total_visto: 100 })).status, 409)
  sim.banco.recusar = true; assert.equal((await chamar('pagar', c)).status, 402); assert.equal((await ver(p)).pago, 0)
  sim.banco.recusar = false; const r = await chamar('pagar', c); assert.ok(r.pago); assert.equal(r.area.situacao, 'Quitada')
  const [pg] = sim.tabela('Pagamentos'); assert.equal(pg.credito, 450); assert.equal(pg.valor_cobrado, 499); assert.equal(pg.juros_comprador, 24.94); assert.equal(pg.cartao_final, '1111'); assert.equal(pg.nsu, '032416400102')
  assert.ok(!JSON.stringify(sim.planilha.abas).includes('xxxxxxxxxx'))
  const ped = sim.banco.pedidos[r.pedido]; ped.charges[0].amount.summary.refunded = 49900; ped.charges[0].status = 'CANCELED'
  await avisar(sim.aviso(ped)); await avisar(sim.aviso(ped))
  const a = await ver(p); assert.equal(a.pago, 0); assert.equal(a.situacao, 'Aguardando pagamento'); assert.equal(sim.tabela('Pagamentos').length, 2)
})

test('cartão cobrado com a planilha fora do ar: a tela não manda pagar de novo e o aviso completa', async () => {
  const p = await novo(70), c = { acao: 'cartao', passe: p.passe, bin: '411111', parcelas: 1, total_visto: 47406, cifrado: 'x'.repeat(200), titular: 'Fulana' }
  sim.banco.semResposta = true; let r = await chamar('pagar', c); assert.equal(r.status, 502); assert.match(r.erro, /Não pague de novo/); sim.banco.semResposta = false
  sim.planilha.travada = true; r = await chamar('pagar', c); assert.equal(r.status, 200); assert.equal(r.pago, false)
  assert.equal((await avisar(sim.aviso(sim.banco.pedidos[r.pedido]))).status, 503); sim.planilha.travada = false
  await avisar(sim.aviso(sim.banco.pedidos[r.pedido])); assert.equal((await ver(p)).situacao, 'Quitada')
})

test('recusa dados errados, repetidos e fórmulas digitadas', async () => {
  const r = await chamar('inscricao', ficha(8, { documento: '12345678900', nome: 'Só', aceite_lgpd: false, parcelas: 12 }))
  assert.equal(r.status, 422); assert.deepEqual(Object.keys(r.campos).sort(), ['aceite_lgpd', 'dia', 'documento', 'nome', 'parcelas'])
  await novo(8, { nome: '=IMPORTXML("http://x") Teste' }); assert.equal(sim.tabela('Inscrições')[0].nome, '=IMPORTXML("http://x") Teste'); assert.ok(!sim.planilha.abas['Inscrições'][1][2].f)
  assert.equal((await chamar('inscricao', ficha(8))).status, 409)
})

test('passaporte se inscreve e paga com o CPF de quem paga', async () => {
  const p = await novo(9, { documento_tipo: 'Passaporte', documento: 'ab 123456', cod_pais: '49', telefone: '15112345678' })
  assert.equal(sim.tabela('Inscrições')[0].documento_numero, 'AB123456')
  assert.equal((await chamar('pagar', { acao: 'pix', passe: p.passe })).status, 422)
  await paga(p, { cpf_pagador: sim.CPF(90) }); assert.equal((await ver(p)).situacao, 'Quitada')
  assert.equal((await chamar('area', { acao: 'entrar', documento: 'AB-123456' })).area.situacao, 'Quitada')
})

test('transferência: aceite, parte do valor, parcelas do resto, cadeia', async () => {
  const a = await novo(10, { parcelas: 10, dia: 5 }); for (let k = 0; k < 3; k++) await paga(a)
  const f = { acao: 'transferir', passe: a.passe, tipo: 'Vaga e valor', para_documento: sim.CPF(11) }
  assert.equal((await chamar('area', f)).situacao, 'Aguardando aceite')
  assert.equal((await ver(a)).pago, 13500) // ainda é de quem doa
  const b = await novo(11, { forma: 'Transferência' }); let s = await ver(b); assert.equal(s.esperando[0].valor, 13500); assert.equal(s.esperando[0].de, 'Pessoa')
  await chamar('area', { acao: 'aceitar', passe: b.passe, transferencia: s.esperando[0].id })
  s = await ver(b); assert.equal(s.pago, 13500); assert.equal(s.situacao, 'Confirmada'); assert.ok(s.pode_refazer)
  const doou = await ver(a); assert.equal(doou.situacao, 'Transferida'); assert.equal(doou.pago, 0); assert.equal(doou.saldo, 0); assert.equal(doou.enviadas[0].situacao, 'Concluída')
  s = (await chamar('area', { acao: 'parcelas', passe: b.passe, parcelas: 3, dia: 10 })).area
  assert.deepEqual(s.parcelas.map(x => [x.valor, x.situacao === 'Paga']), [[13500, true], [10500, false], [10500, false], [10500, false]])
  await paga(b); assert.equal((await ver(b)).proxima.numero, 3)
  const c = await novo(12); await paga(await novo(13)) // parte do valor
  assert.equal((await chamar('area', { acao: 'transferir', passe: b.passe, tipo: 'Só o valor', valor: 99999, para_documento: sim.CPF(12) })).status, 422)
  await chamar('area', { acao: 'transferir', passe: b.passe, tipo: 'Só o valor', valor: 4000, para_documento: sim.CPF(12) })
  await chamar('area', { acao: 'aceitar', passe: c.passe, transferencia: (await ver(c)).esperando[0].id })
  assert.equal((await ver(b)).pago, 20000); assert.equal((await ver(c)).pago, 4000); assert.equal((await ver(b)).situacao, 'Confirmada')
  const adm = await equipe({ acao: 'ver' }); assert.deepEqual(adm.conferir, [])
  // desfazer devolve o valor; quem doou volta
  const t = adm.transferencias.find(x => x.valor === 4000); await equipe({ acao: 'desfazer', transferencia: t.id }); assert.equal((await ver(b)).pago, 24000)
  // já se pode fazer nova inscrição depois de transferir a vaga
  await novo(10)
})

test('parcela paga durante a espera vai junto; paga depois, a equipe é avisada', async () => {
  const a = await novo(50, { parcelas: 10, dia: 5 }), b = await novo(51, { forma: 'Transferência' }); await paga(a); const velho = await pix(a)
  await chamar('area', { acao: 'transferir', passe: a.passe, tipo: 'Vaga e valor', para_documento: sim.CPF(51) })
  await paga(a); await chamar('area', { acao: 'aceitar', passe: b.passe, transferencia: (await ver(b)).esperando[0].id })
  assert.equal((await ver(b)).pago, 9000); assert.equal((await ver(a)).situacao, 'Transferida'); assert.deepEqual((await equipe({ acao: 'ver' })).conferir, [])
  await avisar(sim.aviso(sim.pagarNoBanco(velho.pedido))); assert.match((await equipe({ acao: 'ver' })).conferir[0].msg, /Passou a vaga/)
})

test('gratuidade só é repassada com aval, mesmo depois de trocar de mãos', async () => {
  const a = await novo(16); let r = await equipe({ acao: 'pagamento', id: a.codigo, forma: 'Gratuidade', valor: 45000, observacao: 'Sorteio de um grupo' }); assert.equal(r.status, 200, r.erro)
  assert.equal((await ver(a)).situacao, 'Quitada')
  const f = { acao: 'transferir', passe: a.passe, tipo: 'Vaga e valor', para_documento: sim.CPF(17) }
  r = await chamar('area', f); assert.equal(r.situacao, 'Aguardando aval')
  const b = await novo(17); assert.equal((await ver(b)).esperando.length, 0)
  r = await equipe({ acao: 'aval', transferencia: r.id }, 'Tesouraria', 'tesouraria-teste'); assert.equal(r.status, 200); assert.equal(r.transferencias[0].aval, 'Tesouraria')
  await chamar('area', { acao: 'aceitar', passe: b.passe, transferencia: (await ver(b)).esperando[0].id }); assert.equal((await ver(b)).situacao, 'Quitada')
  assert.equal((await chamar('area', { ...f, passe: b.passe, para_documento: sim.CPF(18) })).situacao, 'Aguardando aval')
  assert.equal(r.pagamentos[0].cobrado, 0)
})

test('equipe: registro manual, transferência direta, cancelamento e diferença apontada', async () => {
  const a = await novo(20), b = await novo(21)
  assert.equal((await equipe({ acao: 'pagamento', id: a.codigo, forma: 'Dinheiro', valor: 45001, observacao: 'x' })).status, 422)
  assert.equal((await equipe({ acao: 'pagamento', id: a.codigo, forma: 'Dinheiro', valor: 20000, observacao: '' })).status, 422)
  await equipe({ acao: 'pagamento', id: a.codigo, forma: 'PIX direto', valor: 20000, observacao: 'Recebido pela tesouraria' })
  let r = await equipe({ acao: 'transferir', id: a.codigo, tipo: 'Vaga e valor', para_documento: sim.CPF(21) }); assert.equal(r.status, 200, r.erro)
  assert.equal((await ver(b)).pago, 20000); assert.equal((await ver(a)).situacao, 'Transferida')
  r = await equipe({ acao: 'cancelar', id: b.codigo, motivo: 'Desistiu' }); const p = r.pessoas.find(x => x.id === b.codigo); assert.equal(p.situacao, 'Cancelada'); assert.equal(p.pago, 20000) // fica com o evento
  assert.deepEqual(r.conferir, [])
  sim.planilha.abas['Pagamentos'][1][5] = { v: 999 }; assert.ok((await equipe({ acao: 'ver' })).conferir.length)
  assert.equal((await chamar('admin', { acao: 'entrar', encargo: 'Inscrições', senha: 'errada' })).status, 401)
})

test('rotina diária acha o pagamento que ficou sem aviso e importa o extrato oficial', async () => {
  const p = await novo(30), q = await pix(p); sim.pagarNoBanco(q.pedido); assert.equal((await ver(p)).pago, 0)
  assert.equal((await rotina(new Request('http://localhost/api/rotina'))).status, 401)
  Object.assign(process.env, { CRON_SECRET: 'segredo-cron', PAGBANK_EDI_USUARIO: '1', PAGBANK_EDI_TOKEN: '2' })
  const ch = sim.banco.pedidos[q.pedido].charges[0].id
  sim.banco.extrato = u => { const [, , , tipo] = u.pathname.split('/'); return new Response(JSON.stringify({ detalhes: tipo === 'transactional' ? [{ movimento_api_codigo: 'C7DB', codigo_transacao: ch.replace(/CHAR_|-/g, ''), codigo_venda: '666667', valor_total_transacao: 450, taxa_intermediacao: 4.46, valor_liquido_transacao: 445.54, parcela: '1', tipo_evento: '1' }] : [], pagination: { totalPages: 1 } }), { headers: { validado: 'TRUE' } }) }
  const r = await (await rotina(new Request('http://localhost/api/rotina', { headers: { authorization: 'Bearer segredo-cron' } }))).json()
  assert.equal(r.pedidos.pagos, 1); assert.equal((await ver(p)).situacao, 'Quitada')
  const ex = sim.tabela('Extrato PagBank'); assert.equal(ex.length, 1); assert.equal(ex[0].id_inscricao, p.codigo); assert.equal(ex[0].valor_liquido_transacao, 445.54)
  sim.banco.extrato = null
})

test('limite de vagas e planilha ocupada', async () => {
  const { default: evento } = await import('../evento.mjs'), l = evento.inscricao.limite
  evento.inscricao.limite = 1; await novo(40); assert.equal((await chamar('inscricao', ficha(41))).status, 409); evento.inscricao.limite = l
  sim.planilha.falhar = 1; await novo(41)
})

const estado = async () => (await situacao()).json()
const posicao = async (valor, ...quem) => equipe({ acao: 'posicao', valor }, ...quem)
test('chave: desligada ninguém entra, só o encargo de Inscrições muda, e quem já pagou parte continua pagando', async () => {
  sim.ligar_chave('Desligadas'); assert.deepEqual(await estado(), { inscricoes: false, area: false }); assert.equal((await chamar('inscricao', ficha(42))).status, 403)
  for (const v of ['', 'ligadas?', 'Sim']) { sim.ligar_chave(v); assert.equal((await chamar('inscricao', ficha(42))).status, 403) } // valor estranho conta como desligada
  sim.planilha.abas['Configuração'].length = 1; assert.equal((await chamar('inscricao', ficha(42))).status, 403)
  assert.equal((await posicao('Ligadas', 'Tesouraria', 'tesouraria-teste')).status, 403)
  assert.equal((await chamar('admin', { acao: 'posicao', valor: 'Ligadas' })).status, 401)
  let r = await posicao('Ligadas'); assert.equal(r.posicao, 'Ligadas'); assert.equal(r.chave.por, 'Inscrições'); assert.match(r.historico[0].acao, /Chave/)
  const p = await novo(42, { parcelas: 3, dia: 5 }); assert.deepEqual(await estado(), { inscricoes: true, area: true })
  await posicao('Desligadas'); assert.equal((await chamar('inscricao', ficha(43))).status, 403); await paga(p); assert.equal((await ver(p)).situacao, 'Confirmada')
  sim.banco.falhar = 1; r = await posicao('Ligadas'); assert.equal(r.status, 409); assert.equal((await estado()).inscricoes, false) // PagBank fora: não liga
})

test('modo de teste: só a equipe, R$ 1,00 por parcela, e sem se misturar com as de verdade', async () => {
  const real = await novo(60, { parcelas: 3, dia: 5 }); await paga(real)
  await posicao('Teste'); const c = { cookie: biscoito }
  assert.equal((await chamar('inscricao', ficha(60))).status, 403)
  assert.deepEqual((await chamar('inscricao', { acao: 'situacao' })).teste, false); assert.equal((await chamar('inscricao', { acao: 'situacao' }, c)).teste, true)
  assert.equal((await estado()).inscricoes, false) // o público continua vendo desligada
  const t = await chamar('inscricao', ficha(60, { parcelas: 2, dia: 5 }), c); assert.equal(t.status, 200, t.erro) // o mesmo CPF pode testar
  let a = await ver(t); assert.equal(a.total, 200); assert.ok(a.teste); assert.equal((await equipe({ acao: 'ver' })).teste.passos.filter(x => x.ok).length, 1)
  const q = await pix(t); assert.equal(q.valor, 100); sim.pagarNoBanco(q.pedido)
  await chamar('pagar', { acao: 'conferir', passe: t.passe, pedido: q.pedido })
  let r = await equipe({ acao: 'ver' }); assert.deepEqual(r.teste.passos.filter(x => !x.ok).map(x => x.nome), ['Aviso automático do PagBank chegou ao site']) // a tela confirmou sozinha, o aviso ainda não veio
  await avisar(sim.aviso(sim.banco.pedidos[q.pedido])); r = await equipe({ acao: 'ver' }); assert.ok(r.teste.passos.every(x => x.ok)); assert.deepEqual(r.conferir, [])
  // CPF: com a equipe abre a de teste; sem a equipe, a de verdade
  assert.equal((await chamar('area', { acao: 'entrar', documento: sim.CPF(60) }, c)).area.total, 200); assert.equal((await chamar('area', { acao: 'entrar', documento: sim.CPF(60) })).area.total, 45000)
  // transferência de teste
  const b = await chamar('inscricao', ficha(61, { forma: 'Transferência' }), c)
  await chamar('area', { acao: 'transferir', passe: t.passe, tipo: 'Vaga e valor', para_documento: sim.CPF(61) }); await chamar('area', { acao: 'aceitar', passe: b.passe, transferencia: (await ver(b)).esperando[0].id })
  a = await ver(b); assert.equal(a.pago, 100); assert.equal(a.maximo_parcelas, 2)
  a = (await chamar('area', { acao: 'parcelas', passe: b.passe, parcelas: 2, dia: 5 })).area; assert.equal(a.proxima.falta, 100)
  await posicao('Ligadas'); assert.equal((await chamar('pagar', { acao: 'pix', passe: b.passe })).status, 403) // teste não anda fora do modo de teste
  assert.equal((await novo(61)).status, 200)
})

test('ligações: aponta o que falta sem derrubar a página', async () => {
  let l = (await equipe({ acao: 'ligacoes' })).ligacoes; assert.deepEqual(l.map(x => x.ok), [true, true, true, true, true])
  assert.equal(sim.tabela('Configuração').find(x => x.chave === 'ultima_conferencia').valor, 'Funcionou')
  sim.planilha.travada = true; sim.banco.falhar = 1; l = (await equipe({ acao: 'ligacoes' })).ligacoes; assert.deepEqual(l.map(x => x.ok), [false, false, true, true, true])
  sim.planilha.travada = false; sim.planilha.fechada = true; l = (await equipe({ acao: 'ligacoes' })).ligacoes
  assert.equal(l[0].ok, false); assert.match(l[0].detalhe, /como Editor, com teste@teste\.iam/)
  assert.ok(!JSON.stringify(await (await chamar('area', { acao: 'entrar', documento: sim.CPF(1) }))).includes('gserviceaccount')) // visitante não vê
})

test('no endereço oficial, a chave de teste do PagBank é recusada', async () => {
  process.env.VERCEL_ENV = 'production'; const p = await novo(80)
  assert.equal((await chamar('pagar', { acao: 'pix', passe: p.passe })).status, 503); assert.equal((await posicao('Ligadas')).status, 409)
  delete process.env.VERCEL_ENV
})
