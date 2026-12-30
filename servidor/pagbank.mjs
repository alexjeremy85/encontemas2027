// Conversa com o PagBank: pedidos (PIX e cartão), taxas e extrato oficial (EDI).
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import evento from '../evento.mjs'
import { Erro, confere, oficial } from './http.mjs'
import { digitos, regra } from './regras.mjs'

function base() {
  const producao = (process.env.PAGBANK_ENV || '').trim() === 'production'
  // Prévia nunca cobra de verdade, e o endereço oficial nunca aceita pagamento de teste
  if (producao !== oficial()) throw new Erro(503, 'Os pagamentos ainda não foram configurados.')
  if (!process.env.PAGBANK_TOKEN) throw new Erro(503, 'Os pagamentos ainda não foram configurados.')
  return producao ? 'https://api.pagseguro.com' : 'https://sandbox.api.pagseguro.com'
}

async function chamar(caminho, corpo) {
  const b = base()
  const r = await fetch(b + caminho, { method: corpo ? 'POST' : 'GET', body: corpo && JSON.stringify(corpo), signal: AbortSignal.timeout(20000),
    headers: { authorization: `Bearer ${process.env.PAGBANK_TOKEN}`, accept: 'application/json', ...(corpo && { 'content-type': 'application/json', 'x-idempotency-key': randomUUID() }) } })
  const j = await r.json().catch(() => ({}))
  if (r.ok) return j
  const e = new Error(`PagBank ${r.status}: ${JSON.stringify(j.error_messages || '').slice(0, 300)}`)
  e.pagbank = r.status; e.campos = (j.error_messages || []).map(m => m.parameter_name).filter(Boolean)
  throw e
}

export const consultar = pedido => chamar('/orders/' + encodeURIComponent(pedido))
export const chavePublicaAoVivo = async () => (await chamar('/public-keys/card')).public_key
export async function chavePublica() {
  if (process.env.PAGBANK_PUBLIC_KEY) return process.env.PAGBANK_PUBLIC_KEY
  return chavePublicaAoVivo()
}

// O que o evento paga ao PagBank por um PIX. Só informa o relatório: se falhar, o pagamento segue.
export const taxaPix = valor => chamar('/charges/fees/calculate?' + new URLSearchParams({ payment_methods: 'PIX', value: valor, show_seller_fees: true }))
  .then(r => r.payment_methods?.pix?.amount?.fees?.seller?.total ?? null).catch(() => null)

// Valor que, tirada a tarifa do cartão, deixa para o evento exatamente o que falta pagar
export const valorNoCartao = credito => Math.ceil((credito + Math.round(regra.cartao_fixo * 100)) / (1 - regra.cartao_taxa) - 1e-6)

export async function planosCartao(credito, bin) {
  const r = await chamar('/charges/fees/calculate?' + new URLSearchParams({
    payment_methods: 'CREDIT_CARD', value: valorNoCartao(credito), max_installments: regra.cartao_parcelas, max_installments_no_interest: 0, credit_card_bin: bin, show_seller_fees: true }))
  const [bandeira, dados] = Object.entries(r.payment_methods?.credit_card || {})[0] || []
  if (!dados?.installment_plans?.length) throw new Erro(422, 'Não consegui consultar esse cartão. Confira o número ou use o PIX.')
  return { bandeira, planos: dados.installment_plans.map(p => ({ parcelas: p.installments, valor_parcela: p.installment_value, total: p.amount.value,
    juros: p.amount.fees?.buyer?.interest || null, taxa: p.amount.fees?.seller?.total ?? null })) }
}

const nomeLimpo = n => String(n).normalize('NFC').replace(/[^\p{L} '.-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)
export const novaReferencia = id => `${id}-${randomBytes(5).toString('hex')}`
export const inscricaoDaReferencia = r => /^(INS-[A-Z0-9]+)-[0-9a-f]{10}$/.exec(r || '')?.[1] || null

// O crédito vai dentro do próprio pedido: na hora da baixa, vale o que o PagBank devolver
const item = (credito, cobrado, parcela) => ({ reference_id: `credito-${credito}-parcela-${parcela || 0}`, name: `Inscricao ${evento.nome} ${evento.ano}`.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), quantity: 1, unit_amount: cobrado })
export const creditoDoPedido = o => { const m = /^credito-(\d+)-parcela-(\d+)$/.exec(o.items?.[0]?.reference_id || ''); return m && { credito: +m[1], parcela: +m[2] || null } }

function pessoa(ins, cpf) {
  const c = { name: nomeLimpo(ins.nome), email: ins.email, tax_id: cpf }
  const t = digitos(ins.telefone)
  if (digitos(ins.cod_pais) === '55' && /^\d{10,11}$/.test(t)) c.phones = [{ country: '55', area: t.slice(0, 2), number: t.slice(2), type: 'MOBILE' }]
  return c
}
const avisos = () => [process.env.WEBHOOK_URL || `${evento.endereco_site}/api/aviso-pagbank`]

export async function criarPix({ ins, cpf, credito, parcela, vence }) {
  const referencia = novaReferencia(ins.id_inscricao)
  const [o, taxa] = await Promise.all([chamar('/orders', {
    reference_id: referencia, customer: pessoa(ins, cpf), items: [item(credito, credito, parcela)],
    qr_codes: [{ amount: { value: credito }, expiration_date: vence.toISOString() }], notification_urls: avisos(),
  }), taxaPix(credito)])
  const qr = o.qr_codes?.[0]
  return { pedido: o, referencia, taxa, texto: qr?.text, imagem: qr?.links?.find(l => l.rel === 'QRCODE.PNG')?.href }
}

export async function pagarCartao({ ins, cpf, titular, cifrado, credito, plano }) {
  const referencia = novaReferencia(ins.id_inscricao)
  const amount = { value: plano.total, currency: 'BRL' }
  if (plano.juros?.total) amount.fees = { buyer: { interest: plano.juros } }
  const pedido = await chamar('/orders', {
    reference_id: referencia, customer: pessoa(ins, cpf), items: [item(credito, plano.total, 0)], notification_urls: avisos(),
    charges: [{ reference_id: referencia, description: 'Inscricao Encontemas', amount, payment_method: {
      type: 'CREDIT_CARD', installments: plano.parcelas, capture: true, soft_descriptor: 'ENCONTEMAS', card: { encrypted: cifrado, store: false }, holder: { name: nomeLimpo(titular), tax_id: cpf } } }],
  })
  return { pedido, referencia }
}

// Assinatura que o PagBank põe em cada aviso
export const avisoAssinado = (bruto, assinatura) => Boolean(assinatura) && confere(createHash('sha256').update(`${process.env.PAGBANK_TOKEN}-${bruto}`).digest('hex'), assinatura)

// Extrato oficial de um dia já encerrado. Pede credencial própria do EDI.
export const temExtrato = () => Boolean(process.env.PAGBANK_EDI_USUARIO && process.env.PAGBANK_EDI_TOKEN)
export async function extratoDoDia(tipo, data) {
  const tudo = []
  for (let pagina = 1, total = 1; pagina <= total; pagina++) {
    const r = await fetch(`https://edi.api.pagbank.com.br/movement/v3.00/${tipo}/${data}?pageNumber=${pagina}&pageSize=1000`, {
      headers: { authorization: 'Basic ' + Buffer.from(`${process.env.PAGBANK_EDI_USUARIO}:${process.env.PAGBANK_EDI_TOKEN}`).toString('base64') } })
    if (!r.ok) throw new Error(`Extrato ${tipo} respondeu ${r.status}`)
    if ((r.headers.get('validado') || '').toLowerCase() === 'false') return null // o PagBank ainda está fechando esse dia
    const j = await r.json()
    tudo.push(...(j.detalhes || [])); total = j.pagination?.totalPages || 1
  }
  return tudo
}
