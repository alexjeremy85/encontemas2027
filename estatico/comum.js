// Peças usadas nas três páginas
export const $ = (s, r = document) => r.querySelector(s)
export const $$ = (s, r = document) => [...r.querySelectorAll(s)]
export const evento = JSON.parse($('#evento').textContent)
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
// Na prévia, com a conta de teste do PagBank, a faixa amarela já diz que nada é cobrado
export const deVerdade = !$('.teste')
export const moeda = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const data = iso => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '')
// Aceita 150, 150,00 e 1.150,50
export const emCentavos = t => Math.round(Number(String(t).replace(/[^\d,]/g, '').replace(',', '.')) * 100) || 0

export class Falha extends Error { constructor(m, d = {}) { super(m); Object.assign(this, d) } }
export async function chamar(rota, corpo) {
  let r, j
  try {
    r = await fetch('/api/' + rota, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
    j = await r.json()
  } catch { throw new Falha('Sem resposta do site. Confira sua internet e tente de novo.') }
  if (!r.ok) throw new Falha(j.erro || 'Algo não funcionou. Tente de novo.', { status: r.status, campos: j.campos, ja_inscrita: j.ja_inscrita, recarregar: j.recarregar })
  return j
}

export function limpar(f) {
  $$('.erro', f).forEach(e => e.remove()); $$('[aria-invalid]', f).forEach(e => { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-errormessage') })
  const r = $('.recado[role]', f); if (r) r.hidden = true
}
// Escreve cada erro ao lado do campo e leva a pessoa até o primeiro
export function apontar(f, campos = {}, msg) {
  let primeiro
  for (const [n, t] of Object.entries(campos)) {
    const c = f.elements[n] || $('#' + n, f), el = c?.length && !c.tagName ? c[0] : c
    if (!el) { msg = t; continue }
    const caixa = el.closest('.campo, .marca') || el.parentNode, p = document.createElement('p')
    p.className = 'erro'; p.id = 'erro-' + n; p.textContent = t; caixa.after(p)
    if (caixa.classList.contains('campo')) caixa.append(p)
    el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-errormessage', p.id)
    primeiro ||= el
  }
  if (msg && (!primeiro || !Object.keys(campos).length)) recado(f, msg)
  primeiro?.focus()
}
export function recado(f, msg, link) {
  const r = $('.recado[role]', f); r.textContent = msg + ' '; if (link) r.insertAdjacentHTML('beforeend', link)
  r.hidden = false; r.scrollIntoView({ block: 'center' })
}
// Trava o botão enquanto o pedido está no caminho: um toque duplo não vira duas cobranças
export async function ocupado(botao, texto, fn) {
  const era = botao.textContent; botao.disabled = true; botao.textContent = texto
  try { return await fn() } finally { botao.disabled = false; botao.textContent = era }
}
export const mascaraCpf = v => v.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
export const guardar = p => sessionStorage.setItem('passe', p)
export const passe = () => sessionStorage.getItem('passe')
export const esquecer = () => sessionStorage.removeItem('passe')
