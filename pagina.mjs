// A página inteira. O conteúdo vem de evento.mjs; a marca, dos arquivos oficiais em estatico/img.
import { existsSync } from 'node:fs'
import { maximoPix } from './servidor/calculo.mjs'

export const datas = e => {
  const n = e.dias.map(d => d.numero)
  return `${n.slice(0, -1).join(', ')} e ${n.at(-1)} de ${e.mes} de ${e.ano}`
}

// A última palavra do tema ganha o itálico da identidade
const titulo = t => t.replace(/(\S+)$/, '<em>$1</em>')

const play = '<svg class="play" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="40"/><path d="M32 24l26 16-26 16z"/></svg>'

const video = (v, classe = '') =>
  `<a class="video ${classe}" data-video="${v.id}" href="https://www.youtube.com/watch?v=${v.id}" aria-label="Assistir: ${v.titulo}"><img src="${v.capa}" alt="" loading="lazy">${play}<b>${v.titulo}</b></a>`

const foto = ([arq, legenda, l, a]) => {
  const grande = existsSync(`estatico/img/g/${arq}-g.webp`) ? `${arq}-g` : arq
  return `<figure style="--f:${l}/${a}"><button type="button" data-foto data-grande="img/g/${grande}.webp" aria-label="Ampliar: ${legenda}"><img src="img/g/${arq}.webp" alt="${legenda}" width="${l}" height="${a}" loading="lazy"></button><figcaption>${legenda}</figcaption></figure>`
}

// Palavras soltas, para a citação aparecer junto com as figuras que chegam
const palavras = (t, desde = 0) => t.split(' ').map((p, i) => `<span style="--n:${desde + i}">${p}</span>`).join(' ')

// Posição real de cada ponto de chegada em relação ao Terra do Saber (km a leste, km ao sul)
const mapa = e => {
  const c = 400, z = 8.6
  const pt = d => [c + d.leste * z, c + d.sul * z]
  return `<svg class="rotas" viewBox="100 20 710 670" aria-hidden="true">${e.distancias.map(d => {
    const [x, y] = pt(d)
    return `<line x1="${x}" y1="${y}" x2="${c}" y2="${c}" pathLength="1" stroke="${d.cor}"/><circle cx="${x}" cy="${y}" r="13" fill="${d.cor}"/>`
  }).join('')}${e.distancias.map(d => {
    const [x, y] = pt(d)
    return `<circle class="viaja" cx="${c}" cy="${c}" r="22" fill="${d.cor}" style="--x:${x - c}px;--y:${y - c}px;--t:${d.min / 9}s"/>`
  }).join('')}<circle cx="${c}" cy="${c}" r="46" fill="#241348"/><circle cx="${c}" cy="${c}" r="15" fill="#fff"/>${e.distancias.map(d => {
    const [x, y] = pt(d)
    return `<text x="${x + 24}" y="${y + 9}">${d.sigla}</text>`
  }).join('')}</svg>`
}

// Evento de dia inteiro: nos calendários, o fim é o dia seguinte ao último
export const limites = e => {
  const fim = new Date(e.termina_em + 'T12:00:00Z')
  fim.setUTCDate(fim.getUTCDate() + 1)
  return [e.comeca_em, fim.toISOString().slice(0, 10)].map(d => d.replaceAll('-', ''))
}
export const lugar = e => `${e.local}, ${e.rua}, ${e.cidade}, ${e.cep}`
const agendaGoogle = e => 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
  action: 'TEMPLATE', text: `${e.edicao} ${e.nome}`, dates: limites(e).join('/'), location: lugar(e), details: e.endereco_site,
}).toString().replaceAll('&', '&amp;')

export const zap = (e, p) => `https://wa.me/55${p.fone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá! Tenho uma dúvida sobre o ${e.edicao} ${e.nome} ${e.ano}.`)}`

// Símbolo oficial do WhatsApp, só em branco, sem mudar o desenho
const simboloZap = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z'

const cartaz = (e, carga) => `<button type="button" class="cartaz" data-foto data-grande="img/cartaz.webp" aria-label="Ampliar o cartaz"><img src="img/cartaz.webp" srcset="img/cartaz-700.webp 700w, img/cartaz.webp 1200w" sizes="(max-width:860px) 92vw, 38vw" width="1200" height="1697" loading="${carga}" alt="Cartaz do ${e.edicao} ${e.nome} ${e.ano}. ${e.tema}. ${datas(e)}, ${e.local}, ${e.cidade}. ${e.preco}, ${e.preco_condicao}. ${e.equipe.map(p => `${p.encargo}: ${p.nome}${p.fone && ', ' + p.fone}`).join('. ')}."></button>`

const cores = ['#ff681b', '#ffbf03', '#0db662', '#00b5b9', '#255cf2', '#8c37eb', '#20192a', '#a45736', '#49c7f7', '#ff9cbf', '#f62692', '#ff2143']

export default e => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e.edicao} ${e.nome} ${e.ano}</title>
<meta name="description" content="${e.tema}. ${datas(e)}, ${e.local}, ${e.cidade}. Evento de Narcóticos Anônimos de interesse especial LGBTQIAPN+.">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${e.edicao} ${e.nome} ${e.ano}">
<meta property="og:description" content="${e.tema}. ${datas(e)}, ${e.local}, ${e.cidade}.">
<meta property="og:image" content="${e.endereco_site}/img/compartilhar.jpg">
<meta property="og:url" content="${e.endereco_site}/">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#241348">
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="192x192" href="img/icone-2027-192.png">
<link rel="apple-touch-icon" href="img/icone-2027-180.png">
<link rel="preload" href="fontes/fraunces.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fontes/dmsans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="estilo.css">
<script src="inicio.js"></script>
</head>
<body>
<a class="pular" href="#inscricoes">Ir para as inscrições</a>

<section class="historia" id="evento">
<div class="palco">
<div class="capa">
<div class="chamada">
<h1>${titulo(e.tema)}</h1>
<img class="assina" src="img/marca-fundo-escuro.svg" alt="${e.edicao} ${e.nome} ${e.ano}" width="1500" height="460">
<p class="data"><span>${datas(e).replace(' de ', '</span> de ')}</p>
<p class="onde">${e.dias.map(d => d.semana).join(', ').replace(/, (?=[^,]*$)/, ' e ')}<br>${e.local}, ${e.cidade}</p>
<p class="acoes"><a class="botao" href="#inscricoes">Inscrições</a><a class="vercartaz" href="#cartaz">Ver o cartaz</a></p>
</div>
${cartaz(e, 'eager')}
</div>
<div class="papel"></div>
<canvas class="cena" aria-hidden="true"></canvas>
<blockquote class="citacao">
<p class="grande">${palavras(e.citacao.abre)}</p>
<p>${palavras(e.citacao.segue, e.citacao.abre.split(' ').length)}</p>
<cite>${e.citacao.fonte}</cite>
</blockquote>
<img class="relevo" src="img/relevo.webp" srcset="img/relevo-800.webp 800w, img/relevo.webp 1254w" sizes="(max-width:860px) 100vw, 56vw" width="1254" height="1254" alt="Emblema do ${e.edicao} ${e.nome} ${e.ano}. Doze figuras coloridas de braços unidos, em papel recortado, formam um círculo em torno do símbolo de serviço de NA, um losango dentro de um círculo com o registro à direita.">
<div class="aceso">
<p class="contagem" data-comeca="${e.comeca_em}" hidden></p>
<p>${e.sobre}</p>
</div>
</div>
</section>

<header class="barra">
<a class="quando" href="#chegar"><b>${datas(e)}</b><span>${e.local}, ${e.cidade}</span></a>
<nav aria-label="Seções do topo"><a href="#evento">O evento</a><a href="#espaco">O espaço</a><a href="#chegar">Como chegar</a><a class="vai" href="#inscricoes">Inscrições</a></nav>
</header>
<nav class="pilula" aria-label="Seções"><a href="#evento">O evento</a><a href="#espaco">O espaço</a><a href="#chegar">Como chegar</a><a class="vai" href="#inscricoes">Inscrições</a></nav>

<main>
<section id="inscricoes" class="inscrever" data-p>
<div>
<div class="revela"><h2>Inscrições <em id="estado">em breve</em></h2>
<div class="discos" aria-hidden="true">${cores.map((c, i) => `<i style="background:${c};--n:${i}"></i>`).join('')}</div></div>
<div class="agora">
${e.preco ? `<p class="preco"><b>${e.preco}</b>${e.preco_condicao}</p>\n` : ''}<p class="preco"><b>${datas(e)}</b>${e.local}, ${e.cidade}</p>
<div id="ligadas" hidden><p>PIX em até ${maximoPix(e.inscricao)} vezes sem juros, ou cartão em até ${e.inscricao.cartao_parcelas} vezes com as taxas do cartão.</p>
<p class="acoes"><a class="botao" href="inscricao">Fazer inscrição</a></p></div>
<div id="desligadas"><p>${e.preco ? 'O formulário e as formas de pagamento' : 'O valor, as formas de pagamento e o formulário'} serão divulgados aqui, nesta página.</p>
<p class="acoes"><a class="botao" href="encontemas-${e.ano}.ics" download>Guardar a data</a><a href="${agendaGoogle(e)}" target="_blank" rel="noopener">Abrir no Google Agenda</a></p></div>
<p class="acoes" id="ja-inscrita" hidden><a href="minha-inscricao">Já me inscrevi</a></p>
</div>
</div>
<div id="cartaz" class="mostra">
${cartaz(e, 'lazy')}
<p class="acoes"><a href="${e.cartaz}" download>Baixar o cartaz</a><button type="button" data-enviar hidden>Compartilhar</button></p>
</div>
</section>

<section class="portal" id="espaco">
<div class="fixo">
<h2>${e.local}</h2>
<div class="janela"><img src="img/g/vista-aerea-g.webp" srcset="img/g/vista-aerea.webp 900w, img/g/vista-aerea-g.webp 1800w" sizes="(max-width:860px) 133vh, 100vw" alt="Vista do ${e.local}: casas de telhado laranja no meio da mata" loading="lazy" width="1800" height="1350"><p class="eco" aria-hidden="true">${e.local}</p></div>
<p class="legenda">Hospedagem em quartos coletivos, refeitório, piscina, lago e gramado.</p>
</div>
</section>

<section class="passeio" aria-label="Fotos do espaço">
<div class="fixo"><div class="trilho">
<h3>Ao ar livre</h3>
${e.fotos_fora.map(foto).join('')}
<h3>Por dentro</h3>
${e.fotos_dentro.map(foto).join('')}
</div></div>
<p class="setas"><button type="button" aria-label="Fotos anteriores">‹</button><button type="button" aria-label="Próximas fotos">›</button></p>
</section>

<section class="filme" data-p>${video(e.videos.espaco, 'largo')}</section>
${e.videos.retrospectiva.id ? `
<section class="filme2" id="video">
<h2>${e.videos.retrospectiva.titulo}</h2>
${video(e.videos.retrospectiva, 'alto')}
</section>
` : ''}
<section id="chegar" class="chegar">
<div class="rota">${mapa(e)}</div>
<div><h2>Como chegar</h2>
<address>Acampamento ${e.local}<br>${e.rua}<br>${e.cidade}, CEP ${e.cep}<br>${e.referencia}</address>
<dl>${e.distancias.map(d => `<div><dt><i style="background:${d.cor}"></i>${d.de}</dt><dd>${d.km} km<span>${d.tempo}</span></dd></div>`).join('')}</dl>
<a class="botao" href="${e.mapa}">Abrir no Google Maps</a></div>
</section>

<section class="gente"><h2>Encargos de serviço</h2>
<ul>${e.equipe.map((p, i) => `<li><a href="${zap(e, p)}" target="_blank" rel="noopener" style="--cor:${['#ffbf03', '#00b5b9', '#ff95c2'][i % 3]}">
<span class="zap"><svg viewBox="0 0 24 24" role="img" aria-label="WhatsApp"><path d="${simboloZap}"/></svg></span>
<span><b>${p.encargo}</b><i>${p.nome}</i><small>${p.fone}</small></span></a></li>`).join('')}</ul></section>
</main>

<footer>
<img src="img/marca-fundo-escuro.svg" alt="${e.edicao} ${e.nome} ${e.ano}" width="1500" height="460" loading="lazy">
<div><p>Narcóticos Anônimos é uma irmandade sem fins lucrativos. Somos adictos em recuperação, que nos reunimos regularmente para ajudarmos uns aos outros a nos mantermos limpos.</p>
<p>Para saber mais sobre NA: <a href="https://www.na.org.br">na.org.br</a></p></div>
</footer>

<dialog id="ampliada" aria-label="Foto ampliada">
<img alt="">
<p></p>
<button type="button" class="ant" aria-label="Foto anterior">‹</button>
<button type="button" class="prox" aria-label="Próxima foto">›</button>
<button type="button" class="fechar" aria-label="Fechar">×</button>
</dialog>
<script src="site.js" defer></script>
</body>
</html>
`
