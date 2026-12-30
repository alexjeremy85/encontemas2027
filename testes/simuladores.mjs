// Google e PagBank de mentira, com respostas no formato da documentação oficial. Nada sai deste computador.
import { createHash, generateKeyPairSync, randomUUID } from 'node:crypto'
import { cabecalhos } from '../servidor/abas.mjs'

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } })
export function ambiente() {
  Object.assign(process.env, {
    SEGREDO_DO_SITE: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres', GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: 'teste@teste.iam.gserviceaccount.com', private_key: privateKey }),
    GOOGLE_SHEETS_SPREADSHEET_ID: 'planilha-teste', PAGBANK_ENV: 'sandbox', PAGBANK_TOKEN: 'token-teste', SENHA_INSCRICOES: 'inscricoes-teste', SENHA_COORDENACAO: 'coordenacao-teste', SENHA_TESOURARIA: 'tesouraria-teste',
  })
  delete process.env.VERCEL_ENV
}

export const planilha = { abas: {}, falhar: 0, gravacoes: 0, travada: false }
export const banco = { pedidos: {}, falhar: 0, recusar: false }
export const ligar_chave = v => { planilha.abas['Configuração'] = [planilha.abas['Configuração'][0], [{ v: 'inscricoes' }, { v }, { v: 46000 }, { v: 'Inscrições' }]] }
export function zerar() {
  planilha.abas = Object.fromEntries(Object.entries(cabecalhos).map(([n, c]) => [n, [c.map(v => ({ v }))]]))
  ligar_chave('Ligadas')
  planilha.falhar = 0; planilha.travada = planilha.fechada = false; banco.semResposta = false; planilha.gravacoes = 0; banco.pedidos = {}; banco.falhar = 0; banco.recusar = false
}
zerar()
export const tabela = n => { const [t, ...l] = planilha.abas[n]; return l.map(x => Object.fromEntries(t.map((c, i) => [c.v, x[i]?.v ?? '']))) }

const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', ...h } })
const valor = c => { const u = c?.userEnteredValue; return u ? (u.formulaValue ? { v: '', f: u.formulaValue } : { v: u.numberValue ?? u.stringValue }) : { v: '' } }

function google(url, op) {
  if (planilha.falhar) { planilha.falhar--; return json({}, 429) }
  if (planilha.fechada) return json({ error: { message: 'The caller does not have permission' } }, 403)
  const nomes = Object.keys(planilha.abas)
  if (url.pathname.endsWith('values:batchGet')) return json({ valueRanges: url.searchParams.getAll('ranges').map(r => ({ values: planilha.abas[r.slice(1, -1)].map(l => l.map(c => c?.v ?? '')) })) })
  if (url.pathname.endsWith(':batchUpdate')) {
    if (planilha.travada) return json({}, 500)
    planilha.gravacoes++
    for (const p of JSON.parse(op.body).requests) {
      const x = p.appendCells || p.updateCells, aba = planilha.abas[nomes[x.sheetId ?? x.start.sheetId]]
      if (p.appendCells) x.rows.forEach(r => aba.push(r.values.map(valor)))
      else aba[x.start.rowIndex][x.start.columnIndex] = valor(x.rows[0].values[0])
    }
    return json({})
  }
  return json({ sheets: nomes.map((title, sheetId) => ({ properties: { sheetId, title } })) })
}

const juros = [0, 0, 526, 706, 887, 1071, 1256, 1444, 1633, 1825, 2018, 2213, 2411] // por 10000, tabela do PagBank
function pagbank(url, op) {
  if (op.headers?.authorization !== 'Bearer token-teste') return json({ error_messages: [{ code: '40101' }] }, 401)
  if (banco.falhar) { banco.falhar--; return json({}, 500) }
  if (url.pathname === '/public-keys/card') return json({ public_key: banco.chave || 'chave-publica-teste' })
  if (url.pathname === '/charges/fees/calculate') {
    const v = +url.searchParams.get('value')
    if (url.searchParams.get('payment_methods') === 'PIX') return json({ payment_methods: { pix: { amount: { value: v, fees: { seller: { total: Math.round(v * .0099) } }, currency: 'BRL' } } } })
    return json({ payment_methods: { credit_card: { visa: { installment_plans: Array.from({ length: +url.searchParams.get('max_installments') }, (_, i) => {
      const n = i + 1, j = Math.round(v * juros[n] / 10000)
      return { installments: n, installment_value: Math.round((v + j) / n), interest_free: !j, amount: { value: v + j, currency: 'BRL', fees: { seller: { total: Math.round(v * .0499) + 40 }, ...(j && { buyer: { interest: { total: j, installments: n } } }) } } }
    }) } } } })
  }
  if (url.pathname === '/orders' && op.method === 'POST') {
    if (banco.semResposta) throw new Error('tempo esgotado')
    const c = JSON.parse(op.body), id = 'ORDE_' + randomUUID().toUpperCase()
    if (!/^\d{11}$/.test(c.customer.tax_id)) return json({ error_messages: [{ code: '40002', parameter_name: 'customer.tax_id' }] }, 400)
    const o = { id, reference_id: c.reference_id, created_at: new Date().toISOString(), customer: c.customer, items: c.items, notification_urls: c.notification_urls }
    if (c.qr_codes) o.qr_codes = c.qr_codes.map(q => ({ id: 'QRCO_' + randomUUID(), ...q, text: '00020101021226830014br.gov.bcb.pix' + id, links: [{ rel: 'QRCODE.PNG', href: 'https://sandbox.api.pagseguro.com/qrcode/QRCO_TESTE/png' }] }))
    if (c.charges) o.charges = c.charges.map(x => ({ ...cobranca(x.amount.value, banco.recusar ? 'DECLINED' : 'PAID'), reference_id: x.reference_id, amount: { ...x.amount, summary: { total: x.amount.value, paid: banco.recusar ? 0 : x.amount.value, refunded: 0 } },
      payment_response: { code: '20000', message: 'SUCESSO', reference: '032416400102', raw_data: { authorization_code: '145803', nsu: '032416400102' } },
      payment_method: { type: 'CREDIT_CARD', installments: x.payment_method.installments, card: { brand: 'visa', first_digits: '411111', last_digits: '1111', holder: x.payment_method.holder } } }))
    banco.pedidos[id] = o
    return json(o, 201)
  }
  const o = banco.pedidos[url.pathname.split('/').pop()]
  return o ? json(o) : json({ error_messages: [{ code: '40401' }] }, 404)
}
const cobranca = (v, status) => ({ id: 'CHAR_' + randomUUID().toUpperCase(), status, created_at: new Date().toISOString(), ...(status === 'PAID' && { paid_at: new Date().toISOString() }), amount: { value: v, currency: 'BRL', summary: { total: v, paid: v, refunded: 0 } } })
export function pagarNoBanco(id) {
  const o = banco.pedidos[id], c = cobranca(o.qr_codes[0].amount.value, 'PAID')
  o.charges = [{ ...c, payment_response: { code: '20000', message: 'SUCESSO', reference: '1606012224352' }, payment_method: { type: 'PIX', pix: { notification_id: 'NTF_' + randomUUID(), end_to_end_id: 'E1823612020270105' + randomUUID().slice(0, 8), holder: { name: 'Pessoa Que Paga', tax_id: '***931180**' } } } }]
  return o
}
export const aviso = o => { const t = JSON.stringify(o); return new Request('http://localhost/api/aviso-pagbank', { method: 'POST', body: t, headers: { 'x-authenticity-token': createHash('sha256').update('token-teste-' + t).digest('hex') } }) }

const verdadeiro = globalThis.fetch
export function ligar() {
  globalThis.fetch = async (u, op = {}) => {
    const url = new URL(u)
    if (url.host === 'oauth2.googleapis.com') return json({ access_token: 'x', expires_in: 3600 })
    if (url.host === 'sheets.googleapis.com') return google(url, op)
    if (url.host === 'sandbox.api.pagseguro.com') return pagbank(url, op)
    if (url.host === 'edi.api.pagbank.com.br') return banco.extrato ? banco.extrato(url) : json({ detalhes: [], pagination: { totalPages: 1 } }, 200, { validado: 'TRUE' })
    if (url.hostname === 'localhost') return verdadeiro(u, op)
    throw new Error('rede bloqueada no teste: ' + url.host)
  }
}
export const CPF = n => { const b = String(100000000 + n * 7919).slice(-9); const d = (s, k) => { let t = 0; for (let i = 0; i < k; i++) t += s[i] * (k + 1 - i); return (t * 10) % 11 % 10 }; const a = b + d(b, 9); return a + d(a, 10) }
