// Contas que o navegador e o servidor fazem do mesmo jeito. Sem rede e sem dados do evento.
export const digitos = v => String(v ?? '').replace(/\D/g, '')

export function cpfValido(v) {
  const c = digitos(v)
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false
  return [9, 10].every(n => {
    let s = 0
    for (let i = 0; i < n; i++) s += c[i] * (n + 1 - i)
    return (s * 10) % 11 % 10 === Number(c[n])
  })
}

/* Datas. A planilha guarda dias desde 30/12/1899, no horário de São Paulo (UTC-3, sem horário de verão). */
const FUSO = 3 * 3600e3, DIA = 86400e3, ZERO = Date.UTC(1899, 11, 30)
export const serial = (d = new Date()) => (d.getTime() - FUSO - ZERO) / DIA
export const doSerial = s => (typeof s === 'number' ? new Date(Math.round((s * DIA + ZERO) / 1000) * 1000) : null) // relógio de São Paulo lido em UTC
export const hoje = (d = new Date()) => Math.floor(serial(d))
export const dia = (a, m, d) => (Date.UTC(a, m - 1, d) - ZERO) / DIA
export const dataBR = s => (doSerial(s)?.toISOString().slice(0, 10).split('-').reverse().join('/') ?? '')
export const dataISO = s => doSerial(s)?.toISOString().slice(0, 10) ?? ''

export function maximoPix(regra, agora = new Date()) {
  const h = doSerial(hoje(agora)), [a, m] = regra.ultima_parcela.split('-').map(Number)
  const meses = (a - h.getUTCFullYear()) * 12 + (m - 1 - h.getUTCMonth()) + 1
  return Math.max(1, Math.min(regra.pix_parcelas, meses))
}

// Divide sem perder centavos: 450 em 11 vezes = dez de 40,91 e uma de 40,90
export const dividir = (total, n) => Array.from({ length: n }, (_, i) => Math.floor(total / n) + (i < total % n ? 1 : 0))

// A primeira vence no dia escolhido deste mês, ou hoje se ele já passou; as outras, mês a mês
export function vencimentos(n, diaEscolhido, agora = new Date()) {
  const h = hoje(agora), d = doSerial(h), a = d.getUTCFullYear(), m = d.getUTCMonth() + 1
  return Array.from({ length: n }, (_, i) => (i === 0 ? Math.max(h, dia(a, m, diaEscolhido)) : dia(a, m + i, diaEscolhido)))
}
