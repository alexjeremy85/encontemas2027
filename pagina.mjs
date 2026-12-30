// A página inteira. O conteúdo vem de evento.mjs; a marca, dos arquivos oficiais em estatico/img.
import { existsSync, readFileSync } from 'node:fs'

const datas = e => {
  const n = e.dias.map(d => d.numero)
  return `${n.slice(0, -1).join(', ')} e ${n.at(-1)} de ${e.mes} de ${e.ano}`
}

const play = '<svg class="play" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="40"/><path d="M32 24l26 16-26 16z"/></svg>'

const video = (v, classe = '') =>
  `<a class="video ${classe}" data-video="${v.id}" href="https://www.youtube.com/watch?v=${v.id}" aria-label="Assistir: ${v.titulo}"><img src="${v.capa}" alt="" loading="lazy">${play}<b>${v.titulo}</b></a>`

const foto = ([arq, legenda, l, a]) => {
  const grande = existsSync(`estatico/img/g/${arq}-g.webp`) ? `${arq}-g` : arq
  return `<figure><button type="button" data-foto data-grande="img/g/${grande}.webp" aria-label="Ampliar: ${legenda}"><img src="img/g/${arq}.webp" alt="${legenda}" width="${l}" height="${a}" loading="lazy"></button><figcaption>${legenda}</figcaption></figure>`
}

// A roda oficial, sem alterar nenhum traço. Cada figura só ganha a direção de onde chega e a sua vez:
// quando a animação termina, o desenho é exatamente o do arquivo.
const roda = () => {
  let i = 0
  return readFileSync('estatico/img/roda.svg', 'utf8')
    .replace(/<g transform="rotate\((-?[\d.]+)\)">/g, (tudo, ang) => {
      const a = ang * Math.PI / 180, vez = i++ % 12
      return `<g transform="rotate(${ang})" class="figura" style="--x:${(Math.sin(a) * 70).toFixed(1)}px;--y:${(-Math.cos(a) * 70).toFixed(1)}px;--vez:${vez}">`
    })
}

export default e => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e.edicao} ${e.nome} ${e.ano}</title>
<meta name="description" content="${datas(e)}, ${e.local}, ${e.cidade}. Evento de Narcóticos Anônimos de interesse especial LGBTQIAPN+.">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${e.edicao} ${e.nome} ${e.ano}">
<meta property="og:description" content="${datas(e)}. ${e.local}, ${e.cidade}.">
<meta property="og:image" content="${e.endereco_site}/img/compartilhar.jpg">
<meta property="og:url" content="${e.endereco_site}/">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#241348">
<link rel="icon" type="image/svg+xml" href="img/icone.svg">
<link rel="apple-touch-icon" href="img/icone-180.png">
<link rel="preload" href="fontes/fraunces.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fontes/dmsans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<a class="pular" href="#sobre">Ir para o conteúdo</a>

<section class="abre">
<div class="papel"><img src="img/relevo.webp" srcset="img/relevo-800.webp 800w, img/relevo.webp 1254w" sizes="(max-width:860px) 100vw, 100vh" width="1254" height="1254" fetchpriority="high" alt="${e.edicao} ${e.nome} ${e.ano}. Doze figuras coloridas de braços unidos, em papel recortado, formam uma roda em torno do símbolo de serviço de NA, um losango dentro de um círculo com o registro à direita."></div>
<div class="convite">
<h1><span class="lido">${e.edicao} ${e.nome} ${e.ano}: </span>Lugar <em>na roda</em></h1>
${e.tema ? `<p class="tema">${e.tema}</p>` : ''}
<div>
<ol class="dias" aria-label="${datas(e)}">${e.dias.map(d => `<li><b>${d.numero}</b>${d.semana}</li>`).join('')}</ol>
<p class="mes">de ${e.mes} de ${e.ano}</p>
<p class="onde">${e.local}, ${e.cidade}</p>
<a class="botao" href="#inscricoes">Inscrições em breve</a>
</div>
</div>
</section>

<header class="barra">
<a class="marca" href="#sobre"><img src="img/roda.svg" alt="" width="640" height="640"><b>${e.edicao} ${e.nome}</b></a>
<nav aria-label="Seções"><a href="#espaco">O espaço</a><a href="#chegar">Como chegar</a><a href="#inscricoes">Inscrições</a></nav>
</header>

<main>
<section id="sobre" class="sobre">
<div class="roda">${roda()}</div>
<div>
<h2>${e.frase}</h2>
${e.sobre.map(p => `<p>${p}</p>`).join('\n')}
</div>
<div class="sentido">
${e.roda.map(p => `<p>${p}</p>`).join('\n')}
<p class="contagem" data-comeca="${e.comeca_em}" hidden></p>
</div>
</section>

${e.videos.retrospectiva.id ? `<section id="video" class="filme">
<h2>${e.videos.retrospectiva.titulo}</h2>
${video(e.videos.retrospectiva, 'alto')}
</section>
` : ''}
<section id="espaco" class="espaco">
<div class="titulo"><h2>${e.local}</h2>
<p>Hospedagem em quartos coletivos, refeitório, piscina, lago e gramado, no meio do verde. Toque em uma foto para ampliar.</p></div>
${video(e.videos.espaco, 'largo')}
<h3>Ao ar livre</h3>
<div class="fotos fora">${e.fotos_fora.map(foto).join('')}</div>
<h3>Por dentro</h3>
<div class="fotos dentro">${e.fotos_dentro.map(foto).join('')}</div>
</section>

<section id="chegar" class="chegar">
<div><h2>Como chegar</h2>
<address>Acampamento ${e.local}<br>${e.rua}<br>${e.cidade}, CEP ${e.cep}<br>${e.referencia}</address>
<a class="botao" href="${e.mapa}">Abrir no Google Maps</a></div>
<dl>${e.distancias.map(([de, km, t]) => `<div><dt>${de}</dt><dd>${km}<span>${t}</span></dd></div>`).join('')}</dl>
</section>

<section id="inscricoes" class="inscrever">
<h2>Inscrições <em>em breve</em></h2>
<p>${e.preco
    ? `${e.preco}, ${e.preco_condicao}. O formulário e a área de parcelas abrem aqui, nesta página.`
    : 'O valor, as formas de pagamento e o formulário serão divulgados aqui, nesta página.'}</p>
</section>

<section class="gente"><h2>Equipe de ${e.ano}</h2>
<dl>${e.equipe.map(([f, n]) => `<div><dt>${f}</dt><dd>${n}</dd></div>`).join('')}</dl></section>
</main>

<footer>
<img src="img/marca-fundo-escuro.svg" alt="${e.edicao} ${e.nome} ${e.ano}" width="1500" height="460" loading="lazy">
<div><p>Narcóticos Anônimos é uma irmandade mundial, sem fins lucrativos, de adictos em recuperação.</p>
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
