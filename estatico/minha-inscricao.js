import { $, $$, apontar, chamar, data, deVerdade, emCentavos, esc, esquecer, evento, guardar, limpar, mascaraCpf, moeda, ocupado, passe, recado } from './comum.js'
import { cartao, fechar, pix } from './pagamento.js'

const entrar = $('#entrar'), caixa = $('#area')
// Só números: ganha pontos de CPF. Com letras: passaporte.
const doc = e => { if (!/[a-z]/i.test(e.target.value)) e.target.value = mascaraCpf(e.target.value) }
entrar.documento.oninput = doc
entrar.onsubmit = async ev => {
  ev.preventDefault(); limpar(entrar)
  try { await ocupado($('.botao', entrar), 'Procurando…', async () => { const r = await chamar('area', { acao: 'entrar', documento: entrar.documento.value }); guardar(r.passe); mostrar(r.area) }) } catch (x) { apontar(entrar, { documento: x.message }) }
}
const sair = () => { esquecer(); caixa.hidden = true; fechar(); entrar.hidden = false; entrar.reset(); entrar.documento.focus() }
async function agir(corpo) { const r = await chamar('area', { passe: passe(), ...corpo }); mostrar(r.area); return r }

const recados = { 'Aguardando pagamento': 'A vaga é confirmada com o primeiro pagamento.', Confirmada: 'Sua vaga está confirmada.', Quitada: 'Está tudo pago. Nos vemos no evento.', Transferida: 'Você passou sua inscrição para outra pessoa.', Cancelada: 'Esta inscrição foi cancelada. Se tiver dúvida, fale com a equipe.' }
const estado = { 'Aguardando aval': 'esperando o aval da equipe', 'Aguardando aceite': 'esperando quem vai receber aceitar', 'Concluída': 'concluída', Recusada: 'recusada por quem ia receber', Desfeita: 'cancelada' }

function mostrar(a) {
  entrar.hidden = true; caixa.hidden = false; fechar()
  const pagar = !a.encerrada && a.saldo > 0
  caixa.innerHTML = `<p class="recado" role="alert" hidden></p>
${a.teste ? `<p class="recado">Inscrição de teste.${deVerdade ? ' O pagamento é de verdade, em valor simbólico.' : ''}</p>` : ''}
<section class="estado"><p>Olá, ${esc(a.nome)}</p><h2 tabindex="-1">${esc(a.situacao)}</h2><p>${recados[a.situacao] || ''}</p>
${a.encerrada ? '' : `<div class="medida" role="img" aria-label="Pago ${moeda(a.pago)} de ${moeda(a.total)}"><i style="width:${Math.min(100, Math.max(0, a.pago / a.total * 100))}%"></i></div><p class="conta"><span>Pago <b>${moeda(a.pago)}</b></span><span>Falta <b>${moeda(a.saldo)}</b></span></p>`}
<p class="codigo">Código ${esc(a.codigo)}</p></section>
${a.esperando.map(t => `<section class="oferta"><h3>${esc(t.de)} quer passar ${t.tipo === 'Vaga e valor' ? 'a inscrição' : 'um valor'} para você</h3><p class="valor">${moeda(t.valor)}</p><div class="rodape"><button type="button" class="link" data-nao="${esc(t.id)}">Recusar</button><button type="button" class="botao" data-sim="${esc(t.id)}">Aceitar</button></div></section>`).join('')}
${pagar && a.pode_refazer ? `<form id="dividir"><h3>Como quer pagar ${moeda(a.saldo)}?</h3><div class="lado"><div class="campo"><label for="parcelas">PIX, em quantas vezes?</label><select id="parcelas">${Array.from({ length: a.maximo_parcelas }, (_, i) => `<option value="${i + 1}">${i ? `${i + 1} vezes de ${moeda(Math.ceil(a.saldo / (i + 1)))}` : 'À vista'}</option>`).join('')}</select></div>
<div class="campo" id="campo-dia" hidden><label for="dia">Melhor dia</label><select id="dia">${evento.dias_vencimento.map(d => `<option value="${d}">Dia ${d}</option>`).join('')}</select></div></div><div class="rodape"><button type="button" class="link" data-cartao>Pagar com cartão</button><button class="botao">Continuar</button></div></form>` : ''}
${pagar && a.proxima ? `<section class="pagar"><button type="button" class="botao" data-pix>${a.proxima.total > 1 ? `Pagar parcela ${a.proxima.numero}: ${moeda(a.proxima.falta)}` : `Pagar ${moeda(a.proxima.falta)} no PIX`}</button>
${a.proxima.total > 1 ? '<p class="nota centro">Pelo PIX, sem juros</p>' : ''}<div class="outras">${a.saldo > a.proxima.falta ? `<button type="button" class="link" data-tudo>Quitar ${moeda(a.saldo)} no PIX</button>` : ''}<button type="button" class="link" data-cartao>Pagar ${moeda(a.saldo)} no cartão</button></div></section>` : ''}
${a.parcelas.length > 1 && !a.encerrada ? `<section><h3>Parcelas</h3><ol class="parcelas">${a.parcelas.map(p => `<li data-s="${p.situacao}"><b>${p.numero}</b><span>${p.situacao === 'Paga' ? 'Paga' : `Vence em ${data(p.vencimento)}`}${p.situacao === 'Atrasada' ? ' <em>em atraso</em>' : ''}</span><strong>${moeda(p.falta && p.falta < p.valor ? p.falta : p.valor)}</strong></li>`).join('')}</ol></section>` : ''}
${a.pagamentos.length + a.recebidas.length ? `<section><h3>O que já entrou</h3><ul class="extrato">${[...a.pagamentos.map(p => [p.em, p.forma, p.valor]), ...a.recebidas.map(t => [t.em, `Recebido de ${esc(t.de)}`, t.valor])].sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(([d, q, v]) => `<li><span>${data(d)}</span><span>${q}</span><strong>${moeda(v)}</strong></li>`).join('')}</ul></section>` : ''}
${a.enviadas.length ? `<section><h3>Transferências que você fez</h3><ul class="extrato">${a.enviadas.map(t => `<li><span>${data(t.em)}</span><span>${esc(t.tipo)}, ${estado[t.situacao] || esc(t.situacao)}${t.situacao.startsWith('Aguardando') ? ` <button type="button" class="link" data-desiste="${esc(t.id)}">Cancelar</button>` : ''}</span><strong>${moeda(t.valor)}</strong></li>`).join('')}</ul></section>` : ''}
${!a.encerrada && a.disponivel > 0 ? `<details id="passar"><summary>Transferir para outra pessoa</summary><form novalidate><p class="recado" role="alert" hidden></p>
<p>O valor sai da sua inscrição e vai para a dela, quando ela aceitar.${a.gratuidade ? ' Como sua inscrição tem gratuidade, a equipe precisa dar o aval antes.' : ''}</p>
<div class="escolhas campo"><label class="escolha"><input type="radio" name="tipo" value="Vaga e valor" checked><span><b>A vaga e o valor</b>Passo ${moeda(a.pago)} e deixo de ir</span></label><label class="escolha"><input type="radio" name="tipo" value="Só o valor"><span><b>Só uma parte do valor</b>Continuo com a minha inscrição</span></label></div>
<div class="campo" id="quanto" hidden><label for="valor">Quanto?</label><small>Até ${moeda(a.disponivel)}</small><input id="valor" name="valor" inputmode="decimal" placeholder="0,00"></div>
<div class="campo"><label for="para_documento">CPF ou passaporte de quem vai receber</label><input id="para_documento" name="para_documento" maxlength="20" autocomplete="off"></div>
<div class="rodape"><button class="botao">Transferir</button></div></form></details>` : ''}
<p class="ja"><a href="${esc(evento.equipe)}">Falar com a equipe</a><button type="button" class="link" data-sair>Sair</button></p>`

  const volta = () => { caixa.hidden = false; scrollTo({ top: 0 }) }, depois = x => { mostrar(x); volta() }
  const liga = (s, fn) => $$(s, caixa).forEach(b => (b.onclick = async () => { limpar(caixa); try { await ocupado(b, 'Um instante…', () => fn(b)) } catch (x) { x.status === 401 ? sair() : recado(caixa, x.message) } }))
  const some = async fn => { await fn(); caixa.hidden = true }
  liga('[data-sair]', sair)
  liga('[data-pix]', () => some(() => pix({ estrangeiro: a.estrangeiro, depois, voltar: volta })))
  liga('[data-tudo]', () => some(() => pix({ tudo: true, estrangeiro: a.estrangeiro, depois, voltar: volta })))
  liga('[data-cartao]', () => some(() => cartao({ valor: a.saldo, depois, voltar: volta })))
  liga('[data-sim]', b => agir({ acao: 'aceitar', transferencia: b.dataset.sim }))
  liga('[data-nao]', b => agir({ acao: 'recusar', transferencia: b.dataset.nao }))
  liga('[data-desiste]', b => agir({ acao: 'cancelar', transferencia: b.dataset.desiste }))
  const d = $('#dividir')
  if (d) { d.parcelas.onchange = () => ($('#campo-dia').hidden = d.parcelas.value === '1'); d.onsubmit = async ev => { ev.preventDefault(); try { await ocupado($('.botao', d), 'Um instante…', () => agir({ acao: 'parcelas', parcelas: +d.parcelas.value, dia: +d.dia.value })) } catch (x) { recado(caixa, x.message) } } }
  const t = $('#passar form')
  if (t) {
    t.para_documento.oninput = doc
    t.onchange = () => ($('#quanto').hidden = t.tipo.value !== 'Só o valor')
    t.onsubmit = async ev => {
      ev.preventDefault(); limpar(t)
      const v = t.tipo.value === 'Só o valor' ? emCentavos(t.valor.value) : a.pago
      if (!t.para_documento.value.trim()) return apontar(t, { para_documento: 'Escreva o CPF ou passaporte.' })
      if (!confirm(`Transferir ${moeda(v)} para ${t.para_documento.value}?`)) return
      try {
        const r = await ocupado($('.botao', t), 'Transferindo…', () => agir({ acao: 'transferir', tipo: t.tipo.value, valor: emCentavos(t.valor.value), para_documento: t.para_documento.value }))
        recado(caixa, r.situacao === 'Aguardando aval' ? 'Pedido enviado. A equipe precisa dar o aval, porque sua inscrição tem gratuidade.' : 'Pedido enviado. Peça para a pessoa entrar em Minha inscrição, neste site, com o CPF ou passaporte dela, e aceitar.'); $('.recado[role]', caixa).classList.add('bom')
      } catch (x) { x.status === 401 ? sair() : apontar(t, x.campos, x.message) }
    }
  }
}
if (passe()) chamar('area', { acao: 'ver', passe: passe() }).then(r => mostrar(r.area)).catch(esquecer)
