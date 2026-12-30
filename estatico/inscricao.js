import { $, $$, apontar, chamar, deVerdade, evento, guardar, limpar, mascaraCpf, moeda, ocupado, recado } from './comum.js'
import { cpfValido, dataBR, digitos, dividir, hoje, vencimentos } from './calculo.js'
import { cartao, pix } from './pagamento.js'

const f = $('#ficha'), seguir = $('#seguir'), voltar = $('#voltar'), TOTAL = evento.valor * 100
let passo = 1, teste = false
// No teste, cada parcela custa R$ 1,00
const valores = n => (teste ? Array(n).fill(100) : dividir(TOTAL, n))
const tipo = () => f.elements.documento_tipo.value, forma = () => f.elements.forma.value

const opcoes = () => ($('#parcelas').innerHTML = Array.from({ length: evento.max_pix }, (_, i) => `<option value="${i + 1}">${i ? `${i + 1} vezes de ${moeda(valores(i + 1)[0])}` : 'À vista'}</option>`).join(''))

function mostrar(n, foco = true) {
  passo = n
  $$('fieldset', f).forEach(x => (x.hidden = +x.dataset.passo !== n))
  $$('.passos li').forEach((l, i) => { l.toggleAttribute('data-feito', i + 1 < n); i + 1 === n ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current') })
  voltar.hidden = n === 1; seguir.textContent = n < 3 ? 'Continuar' : forma() === 'Transferência' ? 'Fazer inscrição' : 'Fazer inscrição e pagar'
  if (foco) { scrollTo({ top: 0 }); $(`fieldset[data-passo="${n}"] :is(input:not([type=radio]),select,textarea)`, f)?.focus({ preventScroll: true }) }
}

function atualizar() {
  const pass = tipo() === 'Passaporte', doc = f.documento
  $('label[for=documento]').textContent = pass ? 'Número do passaporte' : 'Número do CPF'; doc.inputMode = pass ? 'text' : 'numeric'
  $$('[data-se]', f).forEach(x => (x.hidden = !f.elements[x.dataset.se].checked))
  $$('[data-soube]', f).forEach(x => (x.hidden = !f.como_soube.value.startsWith(x.dataset.soube)))
  $$('[data-forma]', f).forEach(x => (x.hidden = x.dataset.forma !== forma()))
  const n = +f.parcelas.value; $('#campo-dia').hidden = n === 1
  const v = valores(n)
  $('#previa').innerHTML = n === 1 ? '' : vencimentos(n, +f.dia.value).map((d, i) => `<li><span>${d === hoje() ? 'Hoje' : dataBR(d)}</span><b>${moeda(v[i])}</b></li>`).join('')
  if (passo === 3) seguir.textContent = forma() === 'Transferência' ? 'Fazer inscrição' : 'Fazer inscrição e pagar'
}
f.addEventListener('change', atualizar)
f.documento.addEventListener('input', () => { if (tipo() === 'CPF') f.documento.value = mascaraCpf(f.documento.value) })
f.elements.documento_tipo.forEach(r => r.addEventListener('change', () => { f.documento.value = '' }))
f.telefone.addEventListener('input', () => {
  if (digitos(f.cod_pais.value) !== '55') return
  const d = digitos(f.telefone.value).slice(0, 11)
  f.telefone.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d
})

function conferir(n) {
  const e = {}, v = k => f.elements[k].value.trim(), br = digitos(v('cod_pais')) === '55'
  if (n === 1) {
    if (v('nome').split(/\s+/).length < 2) e.nome = 'Escreva nome e sobrenome. Pode ser o nome social.'
    if (tipo() === 'CPF' ? !cpfValido(v('documento')) : v('documento').length < 5) e.documento = tipo() === 'CPF' ? 'Esse CPF não existe. Confira os números.' : 'Confira o número do passaporte.'
    if (digitos(v('telefone')).length < (br ? 10 : 6)) e.telefone = br ? 'Escreva o DDD e o número.' : 'Confira o telefone.'
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v('email'))) e.email = 'Confira o e-mail.'
    if (v('cidade_pais').length < 2) e.cidade_pais = 'Escreva sua cidade.'
  }
  if (n === 2 && !v('como_soube')) e.como_soube = 'Escolha uma opção.'
  if (n === 3) {
    if (!forma()) e.forma = 'Escolha uma opção.'
    if (!f.maior_idade.checked) e.maior_idade = 'O evento é só para maiores de 18 anos.'
    if (!f.aceite_lgpd.checked) e.aceite_lgpd = 'É preciso aceitar para se inscrever.'
    if (!f.aceite_desistencia.checked) e.aceite_desistencia = 'É preciso aceitar para se inscrever.'
  }
  return e
}
const doPasso = { como_soube: 2, forma: 3, parcelas: 3, dia: 3, maior_idade: 3, aceite_lgpd: 3, aceite_desistencia: 3 }

voltar.onclick = () => { limpar(f); mostrar(passo - 1) }
f.onsubmit = async ev => {
  ev.preventDefault(); limpar(f)
  const e = conferir(passo)
  if (Object.keys(e).length) return apontar(f, e)
  if (passo < 3) return mostrar(passo + 1)
  const dados = Object.fromEntries([...new FormData(f)])
  for (const c of ['possui_deficiencia', 'interesse_transfer', 'maior_idade', 'aceite_lgpd', 'aceite_desistencia']) dados[c] = f.elements[c].checked
  try {
    await ocupado(seguir, 'Enviando…', async () => {
      const r = await chamar('inscricao', dados); guardar(r.passe)
      // A inscrição já está feita: daqui em diante, um erro no pagamento não pede tudo de novo
      f.hidden = true; $('.passos').hidden = true; $('#ja').hidden = true; $('h1').textContent = 'Inscrição feita'
      if (dados.forma === 'Transferência') return location.assign('minha-inscricao')
      if (dados.forma === 'Cartão') return cartao({ valor: teste ? 100 : TOTAL })
      try { await pix({ estrangeiro: dados.documento_tipo === 'Passaporte' }) } catch { location.assign('minha-inscricao') }
    })
  } catch (x) {
    if (x.ja_inscrita) return recado(f, x.message, '<a href="minha-inscricao">Ver minha inscrição</a>')
    const c = Object.keys(x.campos || {})[0]; if (c) mostrar(doPasso[c] || 1, false)
    apontar(f, x.campos, x.message)
  }
}
$('[data-abre]').onclick = () => { $('#termo').showModal(); $('#termo').scrollTop = 0 }; $('[data-fecha]').onclick = () => $('#termo').close()

// O formulário só aparece com a chave ligada, ou para a equipe no modo de teste
const porta = $('#porta')
async function abrir() {
  let s = {}
  try { s.aberta = (await (await fetch('/api/situacao')).json()).inscricoes } catch { /* a pergunta seguinte decide */ }
  if (!s.aberta) s = await chamar('inscricao', { acao: 'situacao' })
  if (!s.aberta && !s.teste) return (porta.innerHTML = 'As inscrições não estão abertas agora. <a href="./#inscricoes">Voltar para o site</a>')
  teste = s.teste === true
  if (teste) { porta.className = 'recado'; porta.textContent = `Modo de teste: só a equipe vê.${deVerdade ? ' O pagamento é de verdade, R$ 1,00 por parcela.' : ''}`; $('#preco').textContent = 'R$ 1,00 por parcela' } else porta.hidden = true
  for (const x of [f, $('.passos'), $('#ja')]) x.hidden = false
  opcoes(); atualizar(); mostrar(1, false)
}
abrir().catch(x => (porta.textContent = x.message))
