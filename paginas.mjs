// Formulário de inscrição, área de quem se inscreveu e página da equipe.
import { datas, zap } from './pagina.mjs'
import { maximoPix } from './servidor/calculo.mjs'

const base = (e, { titulo, script, teste, corpo, classe = '', aviso = 'Ambiente de teste: nada aqui é cobrado de verdade.' }) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${titulo} | ${e.edicao} ${e.nome} ${e.ano}</title>
<meta name="theme-color" content="#241348">
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="img/icone-2027-180.png">
<link rel="preload" href="fontes/dmsans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fontes/fraunces.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="estilo.css">
<link rel="stylesheet" href="formulario.css">
</head>
<body class="${classe}">
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<header class="topo"><a class="volta" href="./" aria-label="Voltar para o site"><img src="img/emblema-fundo-escuro.svg" alt="" width="48" height="48"></a>
<p><b>${datas(e)}</b><span>${e.local}, ${e.cidade}</span></p></header>
${teste ? `<p class="teste">${aviso}</p>` : ''}
<main id="conteudo">${corpo}</main>
<script type="application/json" id="evento">${JSON.stringify({ ...e.inscricao, max_pix: maximoPix(e.inscricao), equipe: zap(e, e.equipe.find(p => p.encargo === 'Inscrições')) }).replace(/</g, '\\u003c')}</script>
<script type="module" src="${script}"></script>
<noscript><p class="teste">Esta página precisa de JavaScript para funcionar.</p></noscript>
</body>
</html>
`

const campo = (id, rotulo, attrs = '', { dica = '', classe = '', opcional = false } = {}) => `<div class="campo ${classe}"><label for="${id}">${rotulo}${opcional ? ' <i>opcional</i>' : ''}</label>${dica ? `<small id="${id}-dica">${dica}</small>` : ''}<input id="${id}" name="${id}" ${attrs}${dica ? ` aria-describedby="${id}-dica"` : ''}></div>`
const marca = (id, texto) => `<label class="marca"><input type="checkbox" name="${id}" id="${id}"><span>${texto}</span></label>`
const opcoes = l => l.map(o => `<option>${o}</option>`).join('')
const cartao = (nome, valor, titulo, texto) => `<label class="escolha"><input type="radio" name="${nome}" value="${valor}"><span><b>${titulo}</b>${texto}</span></label>`

const termo = e => `<dialog class="janela" id="termo" aria-labelledby="termo-titulo"><h2 id="termo-titulo">Termo de consentimento</h2>
<p>Ao se inscrever no ${e.edicao} ${e.nome}, você consente que seus dados sejam usados só para as finalidades abaixo, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).</p>
<h3>Quais dados</h3><p>Obrigatórios: nome, CPF ou passaporte, e-mail, telefone, cidade e confirmação de maioridade. Opcionais: grupo de escolha, CSA, deficiência ou necessidade especial, interesse em transfer e observações.</p>
<h3>Para quê</h3><p>Fazer sua inscrição, registrar os pagamentos, atender necessidades que você informar e falar com você sobre o evento ou em caso de emergência. Não enviamos e-mails: o endereço é exigido pelo PagBank para registrar a cobrança.</p>
<h3>Com quem</h3><p>Com o PagBank, para processar os pagamentos, e com os servidores do evento que cuidam das inscrições. Seus dados não são vendidos nem usados para publicidade.</p>
<h3>Onde e por quanto tempo</h3><p>Ficam em planilha do Google com acesso restrito. São mantidos pelo tempo necessário para realizar o evento e cumprir obrigações legais e fiscais. Depois disso, são excluídos ou anonimizados.</p>
<h3>Seus direitos</h3><p>Você pode pedir acesso, correção, exclusão ou portabilidade dos seus dados, e retirar o consentimento quando quiser, o que pode impedir sua participação. Fale com o encargo de Inscrições: ${e.equipe.find(p => p.encargo === 'Inscrições').fone}.</p>
<button type="button" class="botao" data-fecha>Entendi</button></dialog>`

export const formulario = (e, teste) => base(e, { titulo: 'Inscrição', script: 'inscricao.js', teste, corpo: `
<h1>Inscrição</h1>
<ol class="passos" aria-label="Etapas"><li aria-current="step">Seus dados</li><li>O evento</li><li>Pagamento</li></ol>
<form id="ficha" novalidate>
<p class="recado" role="alert" hidden></p>
<fieldset data-passo="1"><legend>Seus dados</legend>
${campo('nome', 'Nome completo ou nome social', 'autocomplete="name" maxlength="100"')}
<div class="campo"><span class="rotulo" id="tipo-doc">Documento</span><div class="lado" role="radiogroup" aria-labelledby="tipo-doc"><label class="botaozinho"><input type="radio" name="documento_tipo" value="CPF" checked><span>CPF</span></label><label class="botaozinho"><input type="radio" name="documento_tipo" value="Passaporte"><span>Passaporte</span></label></div></div>
${campo('documento', 'Número do CPF', 'inputmode="numeric" autocomplete="off" maxlength="20"')}
<div class="lado telefone">${campo('cod_pais', 'País', 'inputmode="tel" value="+55" maxlength="5" autocomplete="tel-country-code"', { classe: 'curto' })}${campo('telefone', 'Celular com WhatsApp', 'type="tel" inputmode="tel" autocomplete="tel-national" maxlength="20" placeholder="(11) 99999-9999"')}</div>
${campo('email', 'E-mail', 'type="email" inputmode="email" autocomplete="email" maxlength="120"', { dica: 'O PagBank exige para registrar a cobrança. Não enviamos e-mails.' })}
${campo('cidade_pais', 'Cidade e estado, ou país', 'autocomplete="address-level2" maxlength="80"')}
${campo('senha', 'Crie uma senha de 4 números', 'type="password" inputmode="numeric" maxlength="4" autocomplete="off"', { dica: 'Só será pedida se um dia você quiser transferir sua inscrição.', classe: 'curta' })}
</fieldset>
<fieldset data-passo="2" hidden><legend>O evento</legend>
<div class="lado">${campo('grupo_escolha', 'Grupo de escolha', 'maxlength="100"', { opcional: true })}${campo('csa', 'CSA', 'maxlength="100"', { opcional: true })}</div>
<div class="campo"><label for="grupo_pessoas_observacoes">Vem com outras pessoas? Tem alguma dúvida? <i>opcional</i></label><textarea id="grupo_pessoas_observacoes" name="grupo_pessoas_observacoes" rows="3" maxlength="800"></textarea></div>
${marca('possui_deficiencia', 'Sou pessoa com deficiência ou tenho uma necessidade especial')}
<div class="campo" data-se="possui_deficiencia" hidden><label for="descricao_necessidades">Do que você precisa?</label><small id="nec-dica">Acessibilidade, restrição alimentar, acomodação.</small><textarea id="descricao_necessidades" name="descricao_necessidades" rows="3" maxlength="800" aria-describedby="nec-dica"></textarea></div>
${marca('interesse_transfer', 'Tenho interesse no transfer, um serviço pago à parte')}
<div class="campo"><label for="como_soube">Como você soube do evento?</label><select id="como_soube" name="como_soube"><option value="">Escolha</option>${opcoes(['Cartaz ou material impresso', 'WhatsApp', 'Indicação de companheiro(a/e)', 'Indicação de padrinho/madrinha', 'Grupo ou reunião presencial', 'Redes sociais', 'Outro'])}</select></div>
<div class="campo" data-soube="WhatsApp" hidden><label for="como_soube_dia_whatsapp">Em que dia chegou a mensagem? <i>opcional</i></label><select id="como_soube_dia_whatsapp" name="como_soube_dia_whatsapp"><option value="">Não lembro</option>${opcoes(['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'])}</select></div>
<div class="campo" data-soube="Indicação" hidden><label for="indicado_por">Quem indicou? <i>opcional</i></label><input id="indicado_por" name="indicado_por" maxlength="100"></div>
</fieldset>
<fieldset data-passo="3" hidden><legend>Pagamento</legend>
<p class="valor">${e.preco.replace(/ à vista$/, '')}</p>
<div class="escolhas campo" id="forma" role="radiogroup" aria-label="Como você quer pagar">
${cartao('forma', 'PIX', 'PIX', `Até ${maximoPix(e.inscricao)} vezes, sem juros`)}
${cartao('forma', 'Cartão', 'Cartão de crédito', `Até ${e.inscricao.cartao_parcelas} vezes, com as taxas do cartão`)}
${cartao('forma', 'Transferência', 'Vou receber de outra pessoa', 'Alguém está passando a vaga ou o valor para mim')}
</div>
<div data-forma="PIX" hidden><div class="lado"><div class="campo"><label for="parcelas">Em quantas vezes?</label><select id="parcelas" name="parcelas"></select></div>
<div class="campo" id="campo-dia" hidden><label for="dia">Melhor dia para pagar</label><select id="dia" name="dia">${e.inscricao.dias_vencimento.map(d => `<option value="${d}"${d === 10 ? ' selected' : ''}>Dia ${d}</option>`).join('')}</select></div></div><ol class="previa" id="previa"></ol></div>
<p data-forma="Cartão" class="nota" hidden>Você escolhe as parcelas e digita o cartão na próxima tela.</p>
<p data-forma="Transferência" class="nota" hidden>Faça sua inscrição e depois aceite a transferência em Minha inscrição. Se faltar alguma parte, você paga só a diferença.</p>
<div class="termos">
${marca('maior_idade', 'Tenho 18 anos ou mais')}
${marca('aceite_lgpd', 'Li e aceito o <button type="button" class="link" data-abre="termo">termo de consentimento</button>')}
${marca('aceite_desistencia', 'Sei que, se eu desistir, o valor pago não é devolvido e fica com o evento. Posso transferir para outra pessoa.')}
</div></fieldset>
<div class="rodape"><button type="button" class="link" id="voltar" hidden>Voltar</button><button type="submit" class="botao" id="seguir">Continuar</button></div>
</form>
<p class="ja" id="ja">Já se inscreveu? <a href="minha-inscricao">Ver minha inscrição</a></p>
<section id="cobranca" hidden></section>
${termo(e)}` })

export const minhaInscricao = (e, teste, abertas) => base(e, { titulo: 'Minha inscrição', script: 'minha-inscricao.js', teste, corpo: `
<h1>Minha inscrição</h1>
<form id="entrar" novalidate><p class="recado" role="alert" hidden></p>
${campo('documento', 'CPF ou passaporte', 'autocomplete="off" maxlength="20"')}
<div class="rodape"><button class="botao">Entrar</button></div>
${abertas ? '<p class="ja">Ainda não se inscreveu? <a href="inscricao">Fazer inscrição</a></p>' : ''}</form>
<div id="area" hidden></div><section id="cobranca" hidden></section>` })

export const administracao = (e, teste) => base(e, { titulo: 'Equipe', script: 'administracao.js', teste, classe: 'equipe', corpo: `
<h1>Equipe</h1>
<form id="entrar" novalidate><p class="recado" role="alert" hidden></p>
<div class="campo"><label for="encargo">Encargo</label><select id="encargo" name="encargo"><option>Inscrições</option><option>Coordenação</option><option>Tesouraria</option></select></div>
${campo('senha', 'Senha do encargo', 'type="password" autocomplete="current-password"')}
<div class="rodape"><button class="botao">Entrar</button></div></form>
<div id="painel" hidden></div><dialog class="janela" id="ficha"></dialog>` })
