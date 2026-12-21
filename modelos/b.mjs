// Modelo B, "Tinta": o cartaz como página, papel branco e tinta de verdade.
import { cabeca, datas, video, foto, distancias, equipe, contagem, rodape } from '../partes.mjs'

const CORES = ['#6a1fb5', '#3a35d6', '#1577d2', '#e5173f', '#d8127d', '#e85d00', '#1f8a35']
const letras = (t, k = 0) => [...t].map(l => l === ' ' ? ' ' : `<i style="color:${CORES[k++ % CORES.length]}">${l}</i>`).join('')
// Leitor de tela lê a frase; as letras coloridas são só desenho.
const colorido = t => `<span class="lido">${t}</span><span aria-hidden="true">${t.split(' ').map((p, i) => `<span class="pal">${letras(p, i * 3)}</span>`).join(' ')}</span>`

export default e => `${cabeca(e, ['oswald', 'figtree'])}
<body>
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<main id="conteudo">
<section class="cartaz">
<img class="t1" src="img/tinta-esq.webp" alt=""><img class="t2" src="img/tinta-dir.webp" alt=""><img class="t3" src="img/tinta-topo.webp" alt="">
<canvas class="respingos" aria-hidden="true"></canvas>
<h1>${colorido(e.tema)}</h1>
<div class="selo">
<svg viewBox="0 0 600 600" role="img" aria-label="${e.edicao} ${e.nome}"><defs><path id="arco" d="M36 300a264 264 0 0 1 528 0"/></defs><text><textPath href="#arco" startOffset="50%" text-anchor="middle">${e.edicao} ${e.nome}</textPath></text></svg>
<img src="img/medalhao.webp" alt="Rosto com tinta de arco-íris em volta de um olho colorido, dentro do símbolo de NA em dourado" width="1200" height="1200">
</div>
<ol class="dias" aria-label="${datas(e)}">${e.dias.map(d => `<li><b>${d.numero}</b>${d.semana}</li>`).join('')}</ol>
<div class="info"><p class="mes">${e.mes} de ${e.ano}</p>
<p class="onde">${e.local}, ${e.cidade}</p>
<p><a class="botao" href="#inscricoes">Inscrições em breve</a></p></div>
</section>

<section class="sobre">
<h2>Qualquer adicto, sem julgamento</h2>
<div><p>${e.sobre[0]}</p><p>${e.sobre[1]}</p>${contagem(e)}</div>
</section>

<section class="filmes">
<div class="f1">${video(e.videos.retrospectiva, 'alto')}</div>
<div class="f2"><h2>Como foi e onde será</h2>
<p>O 3º Encontemas em um minuto e meio, e um passeio pelo espaço que nos recebe de novo em ${e.ano}.</p>
${video(e.videos.espaco)}</div>
</section>

<section id="espaco" class="espaco">
<h2>${colorido(e.local)}</h2>
<p>Hospedagem em quartos coletivos, refeitório, piscina, lago e gramado, no meio do verde. Toque nas fotos para ampliar.</p>
<div class="mural">${e.fotos.map(foto).join('')}</div>
</section>

<section id="chegar" class="chegar">
<div><h2>Como chegar</h2>
<address>Acampamento ${e.local}<br>${e.rua}<br>${e.cidade}, CEP ${e.cep}<br>${e.referencia}</address>
<a class="botao" href="${e.mapa}">Abrir no Google Maps</a></div>
${distancias(e)}
</section>

<section id="inscricoes" class="inscrever">
<img src="img/tinta-dir.webp" alt="" loading="lazy">
<h2>Inscrições em breve</h2>
<p class="preco">${e.preco}</p>
<p>${e.preco_condicao[0].toUpperCase() + e.preco_condicao.slice(1)}.<br>O formulário e a área de parcelas abrem aqui, nesta página.</p>
</section>

<section class="gente"><h2>Equipe de ${e.ano}</h2>${equipe(e)}</section>
</main>
${rodape(e)}`
