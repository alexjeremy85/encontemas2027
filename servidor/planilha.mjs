// Conversa com a planilha do Google pela conta de serviço, sem biblioteca.
import { createSign } from 'node:crypto'
import abas, { cabecalhos, formulas } from './abas.mjs'
import { Erro } from './http.mjs'

const BASE = 'https://sheets.googleapis.com/v4/spreadsheets/'
const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url')
let acesso = { ate: 0 }, folhas = null

async function chave() {
  if (acesso.ate > Date.now()) return acesso.token
  let c
  try { c = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON) } catch { throw new Erro(503, 'A planilha ainda não está ligada ao site.') }
  const t = Math.floor(Date.now() / 1000)
  const corpo = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: c.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 })}`
  const assinatura = createSign('RSA-SHA256').update(corpo).sign(c.private_key.replace(/\\n/g, '\n'), 'base64url')
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${corpo}.${assinatura}` }) })
  if (!r.ok) throw new Error('Google recusou a conta de serviço: ' + r.status)
  const j = await r.json()
  acesso = { token: j.access_token, ate: Date.now() + (j.expires_in - 120) * 1000 }
  return acesso.token
}

async function chamar(caminho, corpo) {
  if (!process.env.GOOGLE_SHEETS_SPREADSHEET_ID) throw new Erro(503, 'A planilha ainda não está ligada ao site.')
  for (let vez = 0; ; vez++) {
    const r = await fetch(BASE + process.env.GOOGLE_SHEETS_SPREADSHEET_ID + caminho, {
      method: corpo ? 'POST' : 'GET', headers: { authorization: `Bearer ${await chave()}`, 'content-type': 'application/json' }, body: corpo && JSON.stringify(corpo),
    })
    if (r.ok) return r.json()
    // Repetir uma gravação que talvez tenha entrado criaria linha em dobro: só repete quando o Google diz que recusou (429) ou em leitura
    if (vez < 3 && (r.status === 429 || (!corpo && r.status >= 500))) { await new Promise(s => setTimeout(s, 700 * 2 ** vez + Math.random() * 400)); continue }
    throw Object.assign(new Error(`Planilha respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`), { codigo: r.status })
  }
}

// O que fazer quando a planilha não abre. Só a equipe vê: o visitante recebe a mensagem comum.
export function orientar(e) {
  let c = {}
  try { c = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON) } catch { return 'Falta a variável GOOGLE_SERVICE_ACCOUNT_JSON na Vercel, ou ela foi colada pela metade.' }
  if (!process.env.GOOGLE_SHEETS_SPREADSHEET_ID) return 'Falta a variável GOOGLE_SHEETS_SPREADSHEET_ID na Vercel.'
  if (e.codigo === 404) return 'O Google não achou a planilha. Confira o GOOGLE_SHEETS_SPREADSHEET_ID na Vercel.'
  if (e.codigo === 403 && /disabled|has not been used/i.test(e.message)) return 'A Google Sheets API está desativada no projeto do Google Cloud.'
  if (e.codigo === 403) return `Compartilhe a planilha, como Editor, com ${c.client_email}`
  return ''
}

const apelido = { 'Inscrições': 'inscricoes', 'Parcelas': 'parcelas', 'Pagamentos': 'pagamentos', 'Transferências': 'transferencias', 'Pedidos': 'pedidos', 'Histórico': 'historico', 'Extrato PagBank': 'extrato', 'Configuração': 'configuracao' }
const ESSENCIAIS = ['Inscrições', 'Parcelas', 'Pagamentos', 'Transferências', 'Configuração']

// Lê as abas pedidas. Cada linha vira um objeto; _linha é a posição na planilha.
export async function ler(...extras) {
  const nomes = [...ESSENCIAIS, ...extras]
  const q = new URLSearchParams({ valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' })
  nomes.forEach(n => q.append('ranges', `'${n}'`))
  const { valueRanges } = await chamar('/values:batchGet?' + q)
  const d = { titulos: {} }
  nomes.forEach((n, k) => {
    const [t = [], ...linhas] = valueRanges[k].values || []
    const falta = cabecalhos[n].filter(c => !t.includes(c))
    if (falta.length) throw new Error(`A aba ${n} está sem a coluna ${falta.join(', ')}`)
    d.titulos[n] = t
    const valor = (c, v) => (c === 'documento_numero' && typeof v === 'number' ? String(v).padStart(11, '0') : v ?? '') // CPF digitado à mão perde o zero
    d[apelido[n]] = linhas.map((v, i) => Object.assign(Object.fromEntries(t.map((c, j) => [c, valor(c, v[j])])), { _linha: i + 2 })).filter(o => t.some(c => o[c] !== ''))
  })
  return d
}

const FORMATO = { $: ['CURRENCY', '"R$" #,##0.00'], d: ['DATE', 'dd/mm/yyyy'], h: ['DATE_TIME', 'dd/mm/yyyy hh:mm'], t: ['TEXT', '@'], n: ['NUMBER', '0'] }
function celula(v, tipo, formula) {
  const [type, pattern] = FORMATO[tipo]
  const c = { userEnteredFormat: { numberFormat: formula && tipo === 't' ? { type: 'NUMBER', pattern: 'General' } : { type, pattern } } }
  // Tipo explícito: o que a pessoa digita nunca é lido como fórmula, e o zero à esquerda fica
  if (formula) c.userEnteredValue = { formulaValue: '=' + formula }
  else if (v !== undefined && v !== null && v !== '') c.userEnteredValue = typeof v === 'number' ? { numberValue: v } : { stringValue: String(v) }
  return c
}

async function idDaAba(nome) {
  if (!folhas) folhas = Object.fromEntries((await chamar('?fields=sheets.properties(sheetId,title)')).sheets.map(s => [s.properties.title, s.properties.sheetId]))
  if (!(nome in folhas)) { folhas = null; throw new Error('Não achei a aba ' + nome) }
  return folhas[nome]
}

// Monta uma gravação com várias linhas novas e mudanças; tudo entra junto ou nada entra.
export function gravacao(d) {
  const pedidos = [], faltam = []
  const g = {
    novas(aba, linhas) {
      if (linhas.length) faltam.push(async () => {
        const tit = d.titulos[aba] || cabecalhos[aba], tipos = Object.fromEntries(abas[aba].map(([c, t]) => [c, t]))
        const fs = formulas({ ...cabecalhos, ...d.titulos })[aba] || {}
        return { appendCells: { sheetId: await idDaAba(aba), fields: 'userEnteredValue,userEnteredFormat.numberFormat', rows: linhas.map(l => ({ values: tit.map(c => (tipos[c] ? celula(l[c], tipos[c], fs[c]) : {})) })) } }
      })
      return g
    },
    muda(aba, linha, valores) {
      for (const [c, v] of Object.entries(valores)) faltam.push(async () => ({ updateCells: {
        start: { sheetId: await idDaAba(aba), rowIndex: linha - 1, columnIndex: d.titulos[aba].indexOf(c) }, fields: 'userEnteredValue,userEnteredFormat.numberFormat',
        rows: [{ values: [celula(v, abas[aba].find(x => x[0] === c)[1])] }],
      } }))
      return g
    },
    async grava() {
      for (const f of faltam) pedidos.push(await f())
      if (pedidos.length) await chamar(':batchUpdate', { requests: pedidos })
    },
  }
  return g
}
export const esquecer = () => { acesso = { ate: 0 }; folhas = null }
