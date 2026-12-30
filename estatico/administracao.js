import { $, $$, apontar, chamar, data, deVerdade, emCentavos, esc, limpar, moeda, ocupado, recado } from './comum.js'

const entrar = $('#entrar'), caixa = $('#painel'), ficha = $('#ficha')
let d, aba = 'Pessoas', busca = '', filtro = ''
const doBanco = p => p.forma === 'PIX' || p.forma === 'Cartão'
const soma = (l, k) => l.reduce((s, x) => s + (x[k] || 0), 0)

entrar.onsubmit = async ev => {
  ev.preventDefault(); limpar(entrar)
  try { await ocupado($('.botao', entrar), 'Entrando…', async () => { await chamar('admin', { acao: 'entrar', encargo: entrar.encargo.value, senha: entrar.senha.value }); entrar.senha.value = ''; await agir({ acao: 'ver' }).catch(semPlanilha) }) } catch (x) { apontar(entrar, { senha: x.message }) }
}
async function agir(corpo) { d = await chamar('admin', corpo); pintar(); return d }
const caiu = x => { if (x.status !== 401) return false; ficha.close(); caixa.hidden = true; entrar.hidden = false; recado(entrar, 'Entre de novo para continuar.'); return true }

// Sem planilha não há painel, mas ainda dá para ver qual ligação falta
const semPlanilha = x => {
  if (x.status === 401) throw x
  entrar.hidden = true; caixa.hidden = false
  caixa.innerHTML = `<p class="recado" role="alert">${esc(x.message)}</p><p class="nota">As inscrições estão desligadas.</p><button type="button" class="botao" data-ligacoes>Conferir ligações</button><div id="ligacoes"></div>`
  ligar(caixa)
}
const visto = (ok, opcional) => `<i class="visto" data-ok="${ok ? 'sim' : opcional ? 'talvez' : 'nao'}">${ok ? 'Certo' : opcional ? 'Opcional' : 'Falta'}</i>`
const lugares = { Desligadas: 'Ninguém se inscreve. Quem já se inscreveu continua vendo e pagando.', Teste: `Só a equipe vê o formulário. Cobra ${deVerdade ? 'de verdade, ' : ''}R$ 1,00 por parcela.`, Ligadas: 'O formulário aparece no site para todo mundo.' }
const chave = () => `<section class="chave"><h2>Inscrições</h2><div class="escolhas" role="radiogroup" aria-label="Chave das inscrições">${Object.entries(lugares).map(([v, t]) => `<label class="escolha"><input type="radio" name="posicao" value="${v}"${v === d.posicao ? ' checked' : ''}${d.encargo === 'Inscrições' ? '' : ' disabled'}><span><b>${v === 'Teste' ? 'Em teste' : v}</b>${t}</span></label>`).join('')}</div>
<p class="nota">${d.chave.por ? `Última mudança em ${data(d.chave.em)}, por ${esc(d.chave.por)}.` : ''}${d.encargo === 'Inscrições' ? '' : ' Só o encargo de Inscrições muda esta chave.'}</p>
${d.posicao === 'Teste' ? '<p><a class="botao" href="inscricao" target="_blank">Fazer inscrição de teste</a></p>' : ''}
<details${d.posicao === 'Teste' ? ' open' : ''}><summary>Engrenagens</summary><button type="button" class="link" data-ligacoes>Conferir ligações</button> <button type="button" class="link" data-atualiza>Atualizar</button><div id="ligacoes"></div>
${d.teste ? `<h3>Último teste: ${esc(d.teste.nome)}, ${esc(d.teste.id)}</h3><ul class="extrato">${d.teste.passos.map(p => `<li>${visto(p.ok)}<span>${esc(p.nome)}</span></li>`).join('')}</ul>` : '<p class="nota">Nenhum teste feito ainda.</p>'}</details></section>`

function pintar() {
  entrar.hidden = true; caixa.hidden = false
  const p = d.pessoas.filter(x => !x.teste), testes = soma(d.pagamentos.filter(x => x.teste && x.forma !== 'Gratuidade'), 'credito'), vale = p.filter(x => ['Confirmada', 'Quitada'].includes(x.situacao)), dinheiro = d.pagamentos.filter(x => x.forma !== 'Gratuidade'), pend = d.transferencias.filter(t => t.situacao === 'Aguardando aval')
  caixa.innerHTML = `<p class="quem"><span>${esc(d.encargo)}</span><button type="button" class="link" data-conferir>Conferir com o PagBank</button><button type="button" class="link" data-sair>Sair</button></p>
<p class="recado" role="alert" hidden></p>
<dl class="numeros"><div><dt>Confirmadas</dt><dd>${vale.length}</dd><small>${(q => `${q} ${q === 1 ? 'quitada' : 'quitadas'}`)(p.filter(x => x.situacao === 'Quitada').length)}, limite de ${d.limite}</small></div>
<div><dt>Entrou</dt><dd>${moeda(soma(dinheiro, 'credito'))}</dd><small>sem gratuidades${testes ? `, com ${moeda(testes)} de testes` : ''}</small></div>
<div><dt>Falta receber</dt><dd>${moeda(vale.reduce((s, x) => s + x.aberto, 0))}</dd><small>de quem já confirmou</small></div>
<div><dt>Em atraso</dt><dd>${moeda(vale.reduce((s, x) => s + x.atrasado, 0))}</dd><small>${vale.filter(x => x.atrasadas).length} ${vale.filter(x => x.atrasadas).length === 1 ? 'pessoa' : 'pessoas'}</small></div></dl>
${d.conferir.length ? `<div class="recado">${d.conferir.map(c => `<p><b>${esc(c.msg)}</b> ${c.itens.map(esc).join(', ')}</p>`).join('')}</div>` : '<p class="nota">Conferência: os pagamentos batem com a soma das pessoas.</p>'}
${chave()}
${pend.length ? `<section class="oferta"><h2>Gratuidades esperando aval</h2><ul class="extrato">${pend.map(t => `<li><span>${data(t.em)}</span><span>${esc(t.de)} para ${esc(t.para)}, ${moeda(t.valor)}</span><span><button type="button" class="link" data-aval="${esc(t.id)}">Dar aval</button> <button type="button" class="link" data-desfaz="${esc(t.id)}">Não autorizar</button></span></li>`).join('')}</ul></section>` : ''}
<div class="abas" role="tablist">${['Pessoas', 'Pagamentos', 'Transferências', 'Histórico'].map(a => `<button type="button" role="tab" aria-selected="${a === aba}">${a}</button>`).join('')}</div><div id="lista" role="tabpanel"></div>`
  $$('[role=tab]', caixa).forEach(b => (b.onclick = () => { aba = b.textContent; $$('[role=tab]', caixa).forEach(x => x.setAttribute('aria-selected', x === b)); lista() }))
  $$('[name=posicao]', caixa).forEach(r => (r.onchange = async () => {
    const certeza = { Ligadas: `Ligar as inscrições para todo mundo?${d.teste?.passos.every(p => p.ok) ? '' : ' O último teste ainda não ficou completo.'}`, Teste: 'Ligar o modo de teste? Só a equipe vai ver.', Desligadas: 'Desligar as inscrições?' }[r.value]
    if (!confirm(certeza)) return pintar()
    try { await agir({ acao: 'posicao', valor: r.value }) } catch (x) { if (!caiu(x)) { pintar(); recado(caixa, x.message) } }
  }))
  ligar(caixa); lista()
}

const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const tabela = (cab, linhas) => (linhas.length ? `<div class="rola"><table><thead><tr>${cab.map(c => `<th${c.startsWith('$') ? ' class="n"' : ''}>${c.replace('$', '')}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table></div>` : '<p class="nota">Nada por aqui.</p>')
const n = v => `<td class="n">${moeda(v)}</td>`

function lista() {
  const l = $('#lista'), acha = (...c) => !busca || c.some(x => semAcento(x).includes(semAcento(busca)) || (/\d/.test(busca) && String(x).replace(/\D/g, '').includes(busca.replace(/\D/g, '') || '#')))
  const procura = `<div class="campo busca"><label for="busca">Procurar</label><input id="busca" type="search" value="${esc(busca)}" placeholder="Nome, CPF ou código"></div>`
  if (aba === 'Pessoas') {
    const tipos = ['', 'Quitada', 'Confirmada', 'Em atraso', 'Aguardando pagamento', 'Transferida', 'Cancelada']
    const quais = d.pessoas.filter(p => acha(p.nome, p.documento, p.id) && (!filtro || (filtro === 'Em atraso' ? p.atrasadas : p.situacao === filtro)))
    l.innerHTML = `<div class="lado filtros">${procura}<div class="campo"><label for="filtro">Situação</label><select id="filtro">${tipos.map(t => `<option value="${t}"${t === filtro ? ' selected' : ''}>${t || 'Todas'}</option>`).join('')}</select></div></div><p class="nota" aria-live="polite">${quais.length} de ${d.pessoas.length}</p>`
      + tabela(['Nome', 'Situação', '$Pago', '$Falta', 'Em atraso'], quais.map(p => `<tr><td><button type="button" class="link" data-ficha="${esc(p.id)}">${esc(p.nome)}</button><small>${esc(p.id)}${p.teste ? ', teste' : ''}</small></td><td><span class="tipo" data-s="${esc(p.situacao)}">${esc(p.situacao)}</span></td>${n(p.pago)}${n(p.saldo)}<td>${p.atrasadas ? `${p.atrasadas}, ${moeda(p.atrasado)}` : ''}</td></tr>`))
    $('#filtro').onchange = e => { filtro = e.target.value; lista() }
  } else if (aba === 'Pagamentos') {
    const dias = d.pagamentos.map(p => p.em).sort(), hoje = new Date().toISOString().slice(0, 10)
    l.innerHTML = `<div class="lado filtros"><div class="campo"><label for="de">De</label><input type="date" id="de" value="${dias[0] || hoje}"></div><div class="campo"><label for="ate">Até</label><input type="date" id="ate" value="${dias.at(-1) || hoje}"></div><div class="campo"><button type="button" class="botao" id="baixar">Baixar extrato</button></div></div><div id="extrato"></div>`
    const quais = () => d.pagamentos.filter(p => p.em >= $('#de').value && p.em <= $('#ate').value).sort((a, b) => (a.em < b.em ? 1 : -1))
    const desenha = () => {
      const q = quais(), banco = q.filter(doBanco), linha = f => soma(q.filter(p => p.forma === f), 'credito')
      $('#extrato').innerHTML = `<dl class="numeros menor">${[...['PIX', 'Cartão', 'PIX direto', 'Dinheiro', 'Devolução', 'Gratuidade'].filter(f => q.some(p => p.forma === f)).map(f => [f, linha(f)]), ['Taxas do PagBank', soma(banco, 'taxa')], ['Líquido no PagBank', soma(banco, 'cobrado') - soma(banco, 'juros') - soma(banco, 'taxa')]].map(([a, b]) => `<div><dt>${a}</dt><dd>${moeda(b)}</dd></div>`).join('')}</dl>${banco.some(p => p.taxa === null) ? '<p class="nota">Algumas cobranças ainda estão sem a taxa informada.</p>' : ''}`
        + tabela(['Data', 'Pessoa', 'Forma', '$Vale na inscrição', '$Cobrado', '$Taxa', 'Registro'], q.map(p => `<tr><td>${data(p.em)}</td><td>${esc(p.nome)}<small>${esc(p.id)}${p.teste ? ', teste' : ''}</small></td><td>${esc(p.forma)}${p.vezes ? ` ${esc(p.vezes)}x` : ''}</td>${n(p.credito)}${n(p.cobrado)}<td class="n">${p.taxa === null ? '' : moeda(p.taxa)}</td><td>${esc(p.por)}${p.obs ? `<small>${esc(p.obs)}</small>` : ''}</td></tr>`))
    }
    $('#de').onchange = $('#ate').onchange = desenha; desenha()
    $('#baixar').onclick = () => {
      const reais = v => (v === null ? '' : (v / 100).toFixed(2).replace('.', ',')), c = v => { v = String(v ?? ''); return `"${(/^[=+@\t\r-]/.test(v) && !/^-?[\d,]+$/.test(v) ? "'" + v : v).replace(/"/g, '""')}"` }
      const t = [['Data', 'Inscrição', 'Pessoa', 'Forma', 'Vale na inscrição', 'Cobrado', 'Juros pagos pela pessoa', 'Taxa PagBank', 'Bandeira', 'Vezes', 'Código da cobrança', 'Identificador do PIX', 'Registrado por', 'Observação', 'Teste'], ...quais().reverse().map(p => [data(p.em), p.id, p.nome, p.forma, reais(p.credito), reais(p.cobrado), reais(p.juros), reais(p.taxa), p.bandeira, p.vezes, p.charge, p.e2e, p.por, p.obs, p.teste ? 'Sim' : ''])].map(x => x.map(c).join(';')).join('\r\n')
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = `extrato-${$('#de').value}-a-${$('#ate').value}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    }
  } else if (aba === 'Transferências') {
    l.innerHTML = tabela(['Data', 'De', 'Para', 'O quê', '$Valor', 'Situação', ''], d.transferencias.map(t => `<tr><td>${data(t.em)}</td><td>${esc(t.de)}</td><td>${esc(t.para)}</td><td>${esc(t.tipo)}${t.gratuidade ? '<small>com gratuidade</small>' : ''}</td>${n(t.valor)}<td>${esc(t.situacao)}<small>feita por ${esc(t.por)}${t.aval ? `, aval de ${esc(t.aval)}` : ''}</small></td><td>${['Recusada', 'Desfeita'].includes(t.situacao) ? '' : `<button type="button" class="link" data-desfaz="${esc(t.id)}">Desfazer</button>`}</td></tr>`))
  } else {
    l.innerHTML = procura + tabela(['Quando', 'Pessoa', 'O que aconteceu', 'Por'], d.historico.filter(h => acha(h.nome, h.id, h.acao)).map(h => `<tr><td>${data(h.em)}<small>${h.em.slice(11)}</small></td><td>${esc(h.nome)}<small>${esc(h.id)}</small></td><td>${esc(h.acao)}<small>${esc(h.detalhes)}</small></td><td>${esc(h.por)}</td></tr>`))
  }
  const b = $('#busca'); if (b) b.oninput = () => { busca = b.value; const c = b.selectionStart; lista(); $('#busca').focus(); $('#busca').setSelectionRange(c, c) }
  ligar(l)
}

function ligar(r) {
  const liga = (s, fn) => $$(s, r).forEach(b => (b.onclick = async () => { const av = $('.recado[role]', caixa); if (d) av.hidden = true; try { await ocupado(b, 'Um instante…', () => fn(b)) } catch (x) { caiu(x) || recado({ querySelector: () => av }, x.message) } }))
  liga('[data-ficha]', async b => abrir(b.dataset.ficha))
  liga('[data-aval]', b => agir({ acao: 'aval', transferencia: b.dataset.aval }))
  liga('[data-desfaz]', async b => confirm('Desfazer esta transferência? O valor volta para quem doou.') && agir({ acao: 'desfazer', transferencia: b.dataset.desfaz }))
  liga('[data-ligacoes]', async () => { const r = await chamar('admin', { acao: 'ligacoes' }); $('#ligacoes').innerHTML = `<ul class="extrato">${r.ligacoes.map(l => `<li>${visto(l.ok, l.opcional)}<span>${esc(l.nome)}<small>${esc(l.detalhe)}</small></span></li>`).join('')}</ul>` })
  liga('[data-atualiza]', () => agir({ acao: 'ver' }))
  liga('[data-sair]', async () => { await chamar('admin', { acao: 'sair' }); location.reload() })
  liga('[data-conferir]', async () => { const r = await agir({ acao: 'conferir' }), c = r.conferidos; const a = $('.recado[role]', caixa); a.classList.add('bom'); a.textContent = `Conferi ${c.vistos} cobranças em aberto no PagBank. ${c.pagos ? `Encontrei ${c.pagos} paga${c.pagos > 1 ? 's' : ''} e já dei baixa.` : 'Nenhuma novidade.'}`; a.hidden = false })
}

function abrir(id) {
  const p = d.pessoas.find(x => x.id === id), dela = d.pagamentos.filter(x => x.id === id), encerrada = ['Transferida', 'Cancelada'].includes(p.situacao)
  const form = (nome, titulo, corpo, botao) => `<details><summary>${titulo}</summary><form data-f="${nome}" novalidate><p class="recado" role="alert" hidden></p>${corpo}<div class="rodape"><button class="botao">${botao}</button></div></form></details>`
  ficha.innerHTML = `<button type="button" class="link fechar" data-x>Fechar</button><h2>${esc(p.nome)}</h2>
<p>${esc(p.id)}, inscrição de ${data(p.em)}</p><p>${esc(p.documento)}, <a href="https://wa.me/${esc(p.telefone.replace(/\D/g, ''))}" target="_blank" rel="noopener">${esc(p.telefone)}</a></p>
<p><span class="tipo" data-s="${esc(p.situacao)}">${esc(p.situacao)}</span> Pago <b>${moeda(p.pago)}</b>, falta <b>${moeda(p.saldo)}</b></p>
${dela.length ? `<ul class="extrato">${dela.map(x => `<li><span>${data(x.em)}</span><span>${esc(x.forma)}${x.obs ? `<small>${esc(x.obs)}</small>` : ''}</span><strong>${moeda(x.credito)}</strong></li>`).join('')}</ul>` : ''}
${form('pagamento', 'Registrar pagamento feito por fora', `<div class="lado"><div class="campo"><label for="forma">Forma</label><select id="forma" name="forma"><option>PIX direto</option><option>Dinheiro</option><option>Gratuidade</option><option>Devolução</option></select></div><div class="campo"><label for="valor">Valor</label><input id="valor" name="valor" inputmode="decimal" placeholder="0,00"></div></div>
<div class="campo"><label for="quando">Data</label><input type="date" id="quando" name="data"></div><div class="campo"><label for="observacao">De onde veio</label><small>Fica no registro, com seu encargo e a data.</small><input id="observacao" name="observacao" maxlength="300"></div>`, 'Registrar')}
${p.pago > 0 ? form('transferir', 'Transferir para outra pessoa', `<div class="campo"><label for="tipo">O quê</label><select id="tipo" name="tipo"><option>Vaga e valor</option><option>Só o valor</option></select></div><div class="campo" data-valor hidden><label for="valor2">Valor</label><input id="valor2" name="valor" inputmode="decimal" placeholder="0,00"></div><div class="campo"><label for="para">CPF ou passaporte de quem vai receber</label><small>A pessoa precisa ter feito a inscrição. A transferência vale na hora.</small><input id="para" name="para_documento" maxlength="20"></div>`, 'Transferir') : ''}
${p.situacao === 'Cancelada' ? form('reativar', 'Reativar inscrição', '<div class="campo"><label for="mot">Motivo</label><input id="mot" name="motivo" maxlength="300"></div>', 'Reativar') : encerrada ? '' : form('cancelar', 'Cancelar inscrição', `<div class="campo"><label for="mot">Motivo</label>${p.pago > 0 ? `<small>Os ${moeda(p.pago)} já pagos ficam com o evento.</small>` : ''}<input id="mot" name="motivo" maxlength="300"></div>`, 'Cancelar inscrição')}`
  $('[data-x]', ficha).onclick = () => ficha.close()
  const t = $('[data-f=transferir]', ficha); if (t) t.tipo.onchange = () => ($('[data-valor]', t).hidden = t.tipo.value !== 'Só o valor')
  $$('form', ficha).forEach(f => (f.onsubmit = async ev => {
    ev.preventDefault(); limpar(f)
    const c = Object.fromEntries(new FormData(f)); if ('valor' in c) c.valor = emCentavos(c.valor)
    try { await ocupado($('.botao', f), 'Um instante…', () => agir({ acao: f.dataset.f, id, ...c })); abrir(id) } catch (x) { caiu(x) || apontar(f, x.campos, x.message) }
  }))
  if (!ficha.open) ficha.showModal()
}
chamar('admin', { acao: 'ver' }).then(r => { d = r; pintar() }).catch(x => { if (x.status !== 401) semPlanilha(x) })
