// Telas de PIX e cartão. Servem para a inscrição nova e para as parcelas.
import { $, apontar, chamar, emCentavos, esc, evento, limpar, mascaraCpf, moeda, ocupado, passe, recado } from './comum.js'

let vigia
const parar = () => clearTimeout(vigia)
const caixa = $('#cobranca')
const abrir = html => { parar(); caixa.innerHTML = html; caixa.hidden = false; caixa.scrollIntoView({ block: 'start' }); $('h2', caixa)?.focus() }
export const fechar = () => { parar(); caixa.hidden = true; caixa.innerHTML = '' }

function confirmada(area, depois) {
  const fim = area.situacao === 'Quitada'
  abrir(`<div class="feito"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38"/><path d="M23 41l12 12 23-25"/></svg>
<h2 tabindex="-1">${fim ? 'Inscrição quitada' : 'Vaga confirmada'}</h2><p>${fim ? 'Está tudo pago. Nos vemos no evento.' : `Pagamento recebido. Falta ${moeda(area.saldo)}.`}</p>
<p>Código da sua inscrição: <b>${esc(area.codigo)}</b></p><a class="botao" href="minha-inscricao">Ver minha inscrição</a></div>`)
  if (depois) $('.botao', caixa).onclick = e => { e.preventDefault(); fechar(); depois(area) }
}

// O PagBank exige CPF de quem paga. Quem tem passaporte informa o CPF de alguém que vai pagar.
const campoCpf = (rotulo, dica = '') => `<div class="campo"><label for="cpf_pagador">${rotulo}</label>${dica && `<small>${dica}</small>`}<input id="cpf_pagador" name="cpf_pagador" inputmode="numeric" maxlength="14" autocomplete="off"></div>`

export async function pix({ tudo = false, estrangeiro = false, depois, voltar } = {}) {
  if (!estrangeiro) return gerar()
  abrir(`<form novalidate><h2 tabindex="-1">Pagar com PIX</h2><p class="recado" role="alert" hidden></p>${campoCpf('CPF de quem vai pagar', 'O PagBank só aceita pagamento com CPF. Pode ser de outra pessoa. Se não houver, fale com a equipe.')}
<div class="rodape"><button type="button" class="link" data-volta>Voltar</button><button class="botao">Gerar PIX</button></div></form>`)
  const f = $('form', caixa); $('[data-volta]', f).onclick = () => { fechar(); voltar?.() }
  f.cpf_pagador.oninput = e => (e.target.value = mascaraCpf(e.target.value))
  f.onsubmit = async e => { e.preventDefault(); limpar(f); try { await ocupado($('.botao', f), 'Gerando…', () => gerar(f.cpf_pagador.value)) } catch (x) { apontar(f, x.campos, x.message) } }

  async function gerar(cpf_pagador) {
    const p = await chamar('pagar', { acao: 'pix', passe: passe(), tudo, cpf_pagador })
    abrir(`<div class="pix"><h2 tabindex="-1">Pague com PIX</h2><p class="valor">${moeda(p.valor)}</p>${p.parcela ? `<p>Parcela ${p.parcela}</p>` : ''}
<div class="qr">${/^https:\/\/(sandbox\.)?api\.pagseguro\.com\//.test(p.imagem || '') ? `<img src="${esc(p.imagem)}" alt="QR Code do PIX" width="240" height="240">` : ''}</div>
<button type="button" class="botao" data-copia>Copiar código PIX</button>
<p>No aplicativo do seu banco, escolha PIX e depois Copia e cola. Vale por 24 horas.</p>
<p class="espera" role="status"><i></i>Esperando o pagamento. Esta tela muda sozinha.</p>
<details><summary>Ver o código</summary><textarea readonly rows="4" aria-label="Código PIX">${esc(p.texto)}</textarea></details>
<button type="button" class="link" data-volta>Pagar depois</button></div>`)
    $('.qr img', caixa)?.addEventListener('error', () => $('.qr', caixa).replaceChildren()) // sem a imagem, fica o copia e cola
    $('[data-copia]', caixa).onclick = async e => {
      try { await navigator.clipboard.writeText(p.texto) } catch { $('details', caixa).open = true; $('textarea', caixa).select(); document.execCommand('copy') }
      e.target.textContent = 'Código copiado'; setTimeout(() => (e.target.textContent = 'Copiar código PIX'), 2500)
    }
    $('[data-volta]', caixa).onclick = () => { fechar(); voltar ? voltar() : (location.href = 'minha-inscricao') }
    const desde = Date.now()
    const olhar = async () => {
      if (!document.hidden) try {
        const r = await chamar('pagar', { acao: 'conferir', passe: passe(), pedido: p.pedido })
        if (r.pago) return confirmada(r.area, depois)
      } catch (x) { if (x.status === 401) return ($('.espera', caixa).textContent = 'Para ver a confirmação, entre em Minha inscrição.') }
      vigia = setTimeout(olhar, Date.now() - desde < 180000 ? 5000 : 15000)
    }
    vigia = setTimeout(olhar, 5000)
  }
}

let biblioteca
const carregar = () => (biblioteca ||= new Promise((ok, erro) => {
  const s = document.createElement('script'); s.src = 'https://assets.pagseguro.com.br/checkout-sdk-js/rc/dist/browser/pagseguro.min.js'
  s.onload = ok; s.onerror = () => { biblioteca = null; s.remove(); erro(new Error('Não consegui abrir o pagamento seguro do PagBank. Confira sua internet ou use o PIX.')) }; document.head.append(s)
}))

export function cartao({ valor, depois, voltar } = {}) {
  abrir(`<form novalidate class="cartao"><h2 tabindex="-1">Pagar com cartão</h2><p>Falta pagar <b>${moeda(valor)}</b>. As taxas do cartão entram no valor das parcelas.</p><p class="recado" role="alert" hidden></p>
<div class="campo"><label for="numero">Número do cartão</label><input id="numero" name="numero" inputmode="numeric" autocomplete="cc-number" maxlength="23"></div>
<div class="campo"><label for="titular">Nome escrito no cartão</label><input id="titular" name="titular" autocomplete="cc-name" maxlength="60"></div>
<div class="lado"><div class="campo"><label for="validade">Validade</label><input id="validade" name="validade" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/AA" maxlength="5"></div>
<div class="campo"><label for="cvv">Código de segurança</label><input id="cvv" name="cvv" inputmode="numeric" autocomplete="cc-csc" maxlength="4"></div></div>
${campoCpf('CPF de quem é o cartão')}
<div class="campo"><label for="vezes">Parcelas</label><select id="vezes" name="vezes" disabled><option value="">Digite o número do cartão para ver</option></select></div>
<p class="nota">O número e o código são criptografados no seu aparelho. O site do evento nunca os recebe.</p>
<div class="rodape"><button type="button" class="link" data-volta>Voltar</button><button class="botao">Pagar</button></div></form>`)
  const f = $('form', caixa), dig = v => v.replace(/\D/g, '')
  let planos = [], chave, visto = ''
  carregar().catch(x => recado(f, x.message))
  $('[data-volta]', f).onclick = () => { fechar(); voltar ? voltar() : (location.href = 'minha-inscricao') }
  f.cpf_pagador.oninput = e => (e.target.value = mascaraCpf(e.target.value))
  f.validade.oninput = e => { const d = dig(e.target.value).slice(0, 4); e.target.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d }
  async function opcoes(b) {
    visto = b; f.vezes.disabled = true; f.vezes.innerHTML = '<option value="">Consultando…</option>'
    try {
      const r = await chamar('pagar', { acao: 'opcoes', passe: passe(), bin: b })
      if (visto !== b) return
      planos = r.planos; chave = r.chave; f.vezes.disabled = false
      f.vezes.innerHTML = planos.map(p => `<option value="${p.parcelas}">${p.parcelas}x de ${moeda(p.valor_parcela)} (total ${moeda(p.total)})</option>`).join('')
    } catch (x) { visto = ''; f.vezes.innerHTML = '<option value="">Confira o número do cartão</option>'; apontar(f, { numero: x.message }) }
  }
  f.numero.oninput = e => {
    e.target.value = dig(e.target.value).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ')
    const b = dig(e.target.value).slice(0, 6); if (b.length === 6 && b !== visto) { limpar(f); opcoes(b) }
  }
  f.onsubmit = async e => {
    e.preventDefault(); limpar(f)
    const [m, a] = f.validade.value.split('/'), plano = planos.find(p => p.parcelas === +f.vezes.value), erros = {}
    if (dig(f.numero.value).length < 13) erros.numero = 'Confira o número.'
    if (f.titular.value.trim().length < 3) erros.titular = 'Escreva como está no cartão.'
    if (!(+m >= 1 && +m <= 12 && a?.length === 2)) erros.validade = 'Use mês e ano, como 08/30.'
    if (!/^\d{3,4}$/.test(f.cvv.value)) erros.cvv = 'São 3 ou 4 números.'
    if (dig(f.cpf_pagador.value).length !== 11) erros.cpf_pagador = 'Escreva o CPF.'
    if (!plano) erros.vezes = 'Escolha as parcelas.'
    if (Object.keys(erros).length) return apontar(f, erros)
    try {
      await ocupado($('.botao', f), 'Pagando…', async () => {
        await carregar()
        const c = window.PagSeguro.encryptCard({ publicKey: chave, holder: f.titular.value.trim(), number: dig(f.numero.value), expMonth: m, expYear: '20' + a, securityCode: f.cvv.value })
        if (c.hasErrors) throw Object.assign(new Error('Confira os dados do cartão.'), { campos: {} })
        const r = await chamar('pagar', { acao: 'cartao', passe: passe(), cifrado: c.encryptedCard, bin: dig(f.numero.value).slice(0, 6), titular: f.titular.value.trim(), cpf_pagador: f.cpf_pagador.value, parcelas: plano.parcelas, total_visto: plano.total })
        if (r.pago) return confirmada(r.area, depois)
        abrir('<div class="feito"><h2 tabindex="-1">Pagamento em análise</h2><p>O PagBank ainda está analisando. Não pague de novo: acompanhe em Minha inscrição.</p><a class="botao" href="minha-inscricao">Ver minha inscrição</a></div>')
      })
    } catch (x) { if (x.recarregar) opcoes(visto); apontar(f, x.campos, x.message) }
  }
}
