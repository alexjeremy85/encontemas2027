// Pedaços iguais nos três modelos.
import { existsSync } from 'node:fs'

export const cabeca = (e, fontes) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e.edicao} ${e.nome}</title>
<meta name="description" content="${e.tema} ${datas(e)}, ${e.local}, ${e.cidade}. Evento de Narcóticos Anônimos de interesse especial LGBTQIAPN+.">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${e.edicao} ${e.nome}: ${e.tema}">
<meta property="og:description" content="${datas(e)}. ${e.local}, ${e.cidade}.">
<meta property="og:image" content="${e.endereco_site}/img/compartilhar.jpg">
<meta property="og:url" content="${e.endereco_site}/">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="img/icone.png">
${fontes.map(f => `<link rel="preload" href="fontes/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="comum.css">
<link rel="stylesheet" href="estilo.css">
</head>`

export const datas = e => {
  const n = e.dias.map(d => d.numero)
  return `${n.slice(0, -1).join(', ')} e ${n.at(-1)} de ${e.mes} de ${e.ano}`
}

const play = '<svg class="play" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="40"/><path d="M32 24l26 16-26 16z"/></svg>'

export const video = (v, classe = '') => v.id
  ? `<a class="video ${classe}" data-video="${v.id}" href="https://www.youtube.com/watch?v=${v.id}" aria-label="Assistir: ${v.titulo}"><img src="${v.capa}" alt="" loading="lazy">${play}<b>${v.titulo}</b></a>`
  : `<div class="video ${classe}"><img src="${v.capa}" alt="" loading="lazy"><b>Vídeo em breve</b></div>`

export const foto = ([arq, legenda, l, a], i) => {
  const grande = existsSync(`estatico/img/g/${arq}-g.webp`) ? `${arq}-g` : arq
  return `<figure><button type="button" data-foto="${i}" data-grande="img/g/${grande}.webp" aria-label="Ampliar: ${legenda}"><img src="img/g/${arq}.webp" alt="${legenda}" width="${l}" height="${a}" loading="lazy"></button><figcaption>${legenda}</figcaption></figure>`
}

export const distancias = e => `<dl class="dist">${e.distancias.map(([de, km, t]) => `<div><dt>${de}</dt><dd>${km}<span>${t}</span></dd></div>`).join('')}</dl>`

export const equipe = e => `<dl class="equipe">${e.equipe.map(([f, n]) => `<div><dt>${f}</dt><dd>${n}</dd></div>`).join('')}</dl>`

export const contagem = e => `<p class="contagem" data-comeca="${e.comeca_em}" hidden></p>`

// Enquanto não há preço, a seção de inscrições só avisa que os detalhes virão.
export const avisoInscricoes = e => e.preco
  ? `${e.preco_condicao[0].toUpperCase() + e.preco_condicao.slice(1)}. O formulário e a área de parcelas abrem aqui, nesta página.`
  : 'O valor, as formas de pagamento e o formulário serão divulgados aqui, nesta página.'

export const rodape = e => `<footer>
<p>Narcóticos Anônimos é uma irmandade mundial, sem fins lucrativos, de adictos em recuperação.</p>
<p>Para saber mais sobre NA: <a href="https://www.na.org.br">na.org.br</a></p>
<p>${e.edicao} ${e.nome}, ${e.ano}</p>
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
</html>`
