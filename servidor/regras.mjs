// Regras de dinheiro e documentos. Tudo em centavos e sem rede: dá para testar sozinho.
import evento from '../evento.mjs'
import * as calculo from './calculo.mjs'

export { cpfValido, digitos, dividir, vencimentos, serial, doSerial, hoje, dia, dataBR, dataISO } from './calculo.mjs'
const { cpfValido, digitos, hoje } = calculo

export const regra = evento.inscricao
export const maximoPix = agora => calculo.maximoPix(regra, agora)
// Desligadas: ninguém se inscreve. Teste: só a equipe, a R$ 1,00 por parcela. Ligadas: todo mundo.
export const POSICOES = ['Desligadas', 'Teste', 'Ligadas']
export const ajuste = (d, chave) => d.configuracao.find(c => c.chave === chave)
export const posicao = d => { const v = String(ajuste(d, 'inscricoes')?.valor ?? '').trim(); return POSICOES.includes(v) ? v : 'Desligadas' }
export const REAL = 100
export const TOTAL = Math.round(regra.valor * 100)
export const centavos = v => Math.round((Number(v) || 0) * 100)
export const reais = c => c / 100
export const moeda = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const passaporte = v => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
// CPF escrito com ou sem pontos vira só números; o resto é tratado como passaporte
export const documento = v => (cpfValido(v) && !/[a-z]/i.test(String(v)) ? digitos(v) : passaporte(v))
export const primeiroNome = n => String(n ?? '').trim().split(/\s+/)[0] || ''

const igual = (a, b) => String(a ?? '') === String(b ?? '')
export const ENCERRADAS = ['Transferida', 'Cancelada']

// Situação de uma pessoa a partir dos registros. A planilha faz as mesmas contas com fórmulas.
export function situacaoDe(ins, d) {
  const id = ins.id_inscricao, vistas = new Set()
  const pagamentos = d.pagamentos.filter(p => {
    if (!igual(p.id_inscricao, id)) return false
    if (!p.id_pagamento) return true
    return !vistas.has(p.id_pagamento) && vistas.add(p.id_pagamento)
  })
  const feitas = d.transferencias.filter(t => t.situacao === 'Concluída')
  const entrou = feitas.filter(t => igual(t.para_id, id)), saiu = feitas.filter(t => igual(t.de_id, id))
  const soma = (l, k) => l.reduce((s, x) => s + centavos(x[k]), 0)
  const pago = soma(pagamentos, 'credito') + soma(entrou, 'valor') - soma(saiu, 'valor')
  const total = centavos(ins.valor_total) || TOTAL
  const situacao = ins.situacao_manual || (pago >= total ? 'Quitada' : pago > 0 ? 'Confirmada'
    : saiu.some(t => t.tipo === 'Vaga e valor') ? 'Transferida' : 'Aguardando pagamento')
  const encerrada = ENCERRADAS.includes(situacao)
  let acumulado = 0
  const parcelas = d.parcelas.filter(p => igual(p.id_inscricao, id) && p.cancelada !== 'Sim')
    .sort((a, b) => a.numero - b.numero).map(p => {
      const valor = centavos(p.valor)
      acumulado += valor
      const falta = Math.max(0, Math.min(valor, acumulado - pago))
      return { numero: p.numero, total: p.total_parcelas, vencimento: p.vencimento, valor, falta,
        situacao: encerrada ? 'Encerrada' : falta === 0 ? 'Paga' : p.vencimento < hoje() ? 'Atrasada' : 'Em aberto' }
    })
  // Quem tem gratuidade, direta ou recebida, só repassa com aval
  const gratuidade = pagamentos.some(p => p.forma === 'Gratuidade' && centavos(p.credito) > 0) || entrou.some(t => t.gratuidade === 'Sim')
  const presas = d.transferencias.filter(t => igual(t.de_id, id) && ['Aguardando aval', 'Aguardando aceite'].includes(t.situacao))
  return { situacao, encerrada, total, pago, saldo: encerrada ? 0 : Math.max(0, total - pago), parcelas, pagamentos, entrou, saiu, gratuidade,
    disponivel: Math.max(0, pago - soma(presas, 'valor')), presas,
    // Sempre a parcela aberta mais antiga: pagar fora de ordem nunca deixa buraco
    proxima: encerrada ? null : parcelas.find(p => p.falta > 0) || null }
}

// Inscrição de teste nunca se mistura com as de verdade
export const ehTeste = i => i?.teste === 'Sim'
export function acharInscricao(doc, d, teste = false) {
  const minhas = d.inscricoes.filter(i => i.documento_numero && igual(i.documento_numero, doc) && ehTeste(i) === teste)
  return minhas.findLast(i => !situacaoDe(i, d).encerrada) || minhas.at(-1) || null
}
