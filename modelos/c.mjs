// Modelo C, "Bandeira": a bandeira do orgulho progressista é o próprio cartaz e o menu.
import { cabeca, datas, video, foto, distancias, equipe, contagem, rodape } from '../partes.mjs'

export default e => {
  const [t1, t2, ...t3] = e.tema.split(' ')
  const n = e.dias.map(d => d.numero)
  return `${cabeca(e, ['archivo'])}
<body>
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<main id="conteudo">
<section class="bandeira">
<h1 class="lido">${e.edicao} ${e.nome}: ${e.tema}</h1>
<div class="listras">
<a class="l1" href="#sobre" aria-label="${e.tema} Sobre o evento"><b>${t1} ${t2}</b><span>Sobre</span></a>
<a class="l2" href="#video" aria-label="Ver o vídeo do último encontro"><b>${t3.join(' ')}</b><span>Vídeo</span></a>
<a class="l3" href="#inscricoes" aria-label="${datas(e)}. Inscrições"><b>${n.slice(0, -1).join(', ')} e ${n.at(-1)}</b><span>Inscrições</span></a>
<a class="l4" href="#inscricoes" tabindex="-1" aria-hidden="true"><b>${e.mes} ${e.ano}</b></a>
<a class="l5" href="#espaco" aria-label="${e.local}. Conheça o espaço"><b>${e.local}</b><span>O espaço</span></a>
<a class="l6" href="#chegar" aria-label="${e.cidade}. Como chegar"><b>${e.cidade}</b><span>Como chegar</span></a>
</div>
<div class="chevron" aria-hidden="true"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><i class="c5"></i></div>
<div class="selo"><p>${e.edicao} ${e.nome}</p><img src="img/medalhao.webp" alt="Rosto com tinta de arco-íris em volta de um olho colorido, dentro do símbolo de NA em dourado" width="1200" height="1200"></div>
</section>

<section id="sobre" class="sobre">
<p class="maior">${e.sobre[0]}</p>
<div><p>${e.sobre[1]}</p>${contagem(e)}</div>
</section>

<section id="video" class="filme">
<div><h2>${e.videos.retrospectiva.titulo}</h2>
<p>Um minuto e meio do nosso último encontro, em novembro de 2026, no mesmo lugar para onde voltamos em ${e.ano}.</p></div>
${video(e.videos.retrospectiva, 'alto')}
</section>

<section id="espaco" class="espaco">
<h2>${e.local}</h2>
<div class="grade">${e.fotos.slice(0, 5).map(foto).join('')}</div>
<div class="passeio">${video(e.videos.espaco)}<p>Hospedagem em quartos coletivos, refeitório, piscina, lago e gramado, no meio do verde.</p></div>
<div class="grade resto">${e.fotos.slice(5).map((f, i) => foto(f, i + 5)).join('')}</div>
</section>

<section id="chegar" class="chegar">
<div><h2>Como chegar</h2>
<address>Acampamento ${e.local}<br>${e.rua}<br>${e.cidade}, CEP ${e.cep}<br>${e.referencia}</address>
<a class="botao" href="${e.mapa}">Abrir no Google Maps</a></div>
${distancias(e)}
</section>

<section id="inscricoes" class="inscrever">
<h2>Inscrições em breve</h2>
<p class="preco">${e.preco}</p>
<p>${e.preco_condicao[0].toUpperCase() + e.preco_condicao.slice(1)}. O formulário e a área de parcelas abrem aqui, nesta página.</p>
</section>

<section class="gente"><h2>Equipe de ${e.ano}</h2>${equipe(e)}</section>
</main>
${rodape(e)}`
}
