// Modelo A, "Revelação": sala escura, tudo em preto e branco até a cor chegar.
import { cabeca, datas, video, foto, distancias, equipe, contagem, rodape } from '../partes.mjs'

export default e => `${cabeca(e, ['bodoni', 'figtree'])}
<body>
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<header class="topo">
<b>${e.edicao} ${e.nome}</b>
<nav aria-label="Seções"><a href="#espaco">O espaço</a><a href="#chegar">Como chegar</a><a href="#inscricoes">Inscrições</a></nav>
</header>
<main id="conteudo">
<section class="abre">
<div class="olho">
<img class="cinza" src="img/medalhao.webp" alt="" width="1200" height="1200">
<img class="cor" src="img/medalhao.webp" alt="Rosto com tinta de arco-íris escorrendo em volta de um olho colorido, dentro do símbolo de NA em dourado" width="1200" height="1200">
</div>
<div class="dizer">
<h1>${e.tema.replace(/ /g, '<br>')}</h1>
<p class="quando">${datas(e)}</p>
<p class="onde">${e.local}, ${e.cidade}</p>
<p class="botoes"><span class="breve">Inscrições em breve</span></p>
</div>
</section>

<section class="sobre">
<p class="maior">${e.sobre[0]}</p>
<p>${e.sobre[1]}</p>
${contagem(e)}
</section>

<section class="filme">
${video(e.videos.retrospectiva, 'alto')}
<div>
<h2>${e.videos.retrospectiva.titulo}</h2>
<p>Um minuto e meio do nosso último encontro, em novembro de 2026, no mesmo lugar para onde voltamos em ${e.ano}.</p>
</div>
</section>

<section id="espaco" class="espaco">
<div class="larga"><img src="img/g/vista-aerea-g.webp" alt="Vista do Terra do Saber entre os morros" loading="lazy" width="1800" height="1350"><h2>${e.local}</h2></div>
<div class="linha"><p>Hospedagem em quartos coletivos, refeitório, piscina, lago e gramado, no meio do verde.</p>
<p class="setas"><button type="button" data-fila="fila" data-rolar="-1" aria-label="Fotos anteriores">‹</button><button type="button" data-fila="fila" data-rolar="1" aria-label="Mais fotos">›</button></p></div>
<div class="fila" id="fila" tabindex="0" role="group" aria-label="Fotos do espaço">${e.fotos.map(foto).join('')}</div>
<div class="visita">${video(e.videos.espaco)}</div>
</section>

<section id="chegar" class="chegar">
<div><h2>Como chegar</h2>
<address>Acampamento ${e.local}<br>${e.rua}<br>${e.cidade}, CEP ${e.cep}<br>${e.referencia}</address>
<a class="botao" href="${e.mapa}">Abrir no Google Maps</a></div>
${distancias(e)}
</section>

<section id="inscricoes" class="inscrever">
<div><h2>Inscrições em breve</h2><p>O formulário e a área de parcelas abrem aqui, nesta página.</p></div>
<p class="preco">${e.preco}<span>${e.preco_condicao}</span></p>
</section>

<section class="gente"><h2>Equipe de ${e.ano}</h2>${equipe(e)}</section>
</main>
${rodape(e)}`
