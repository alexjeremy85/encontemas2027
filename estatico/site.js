// Vídeo: a capa é uma imagem leve; o player do YouTube só entra na página depois do clique.
for (const a of document.querySelectorAll('[data-video]')) {
  a.addEventListener('click', ev => {
    if (ev.metaKey || ev.ctrlKey) return
    ev.preventDefault()
    const caixa = document.createElement('div')
    caixa.className = a.className + ' tocando'
    const f = document.createElement('iframe')
    f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1&rel=0&playsinline=1`
    f.title = a.getAttribute('aria-label')
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
    f.allowFullscreen = true
    f.referrerPolicy = 'strict-origin-when-cross-origin'
    caixa.append(f)
    a.replaceWith(caixa)
  })
}

// Galeria ampliada
const caixa = document.getElementById('ampliada')
const fotos = [...document.querySelectorAll('[data-foto]')]
if (caixa && fotos.length) {
  let atual = 0, lista = fotos
  const mostrar = i => {
    atual = (i + lista.length) % lista.length
    const mini = lista[atual].querySelector('img')
    const img = caixa.querySelector('img')
    img.src = lista[atual].dataset.grande
    img.alt = mini.alt
    caixa.querySelector('p').textContent = lista[atual].classList.contains('cartaz') ? '' : mini.alt
  }
  // a miniatura cresce até virar a foto grande, onde o navegador permite
  const mudar = f => document.startViewTransition && document.documentElement.classList.contains('vivo') ? document.startViewTransition(f) : f()
  // o cartaz abre sozinho; as fotos do espaço, em sequência
  const passeando = fotos.filter(b => !b.classList.contains('cartaz'))
  fotos.forEach(b => b.addEventListener('click', () => {
    lista = passeando.includes(b) ? passeando : [b]
    caixa.classList.toggle('sozinha', lista.length === 1)
    const mini = b.querySelector('img')
    mini.style.viewTransitionName = 'foto'
    mudar(() => { mini.style.viewTransitionName = ''; mostrar(lista.indexOf(b)); caixa.showModal() })
  }))
  caixa.querySelector('.ant').addEventListener('click', () => mostrar(atual - 1))
  caixa.querySelector('.prox').addEventListener('click', () => mostrar(atual + 1))
  caixa.querySelector('.fechar').addEventListener('click', () => caixa.close())
  caixa.addEventListener('click', ev => { if (ev.target === caixa) caixa.close() })
  caixa.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowLeft') mostrar(atual - 1)
    if (ev.key === 'ArrowRight') mostrar(atual + 1)
  })
}

// Contagem de dias, sempre pelo calendário de São Paulo
for (const p of document.querySelectorAll('[data-comeca]')) {
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
  const dias = Math.round((Date.parse(p.dataset.comeca) - Date.parse(hoje)) / 864e5)
  if (dias > 0) {
    p.innerHTML = `<b>${dias}</b> ${dias === 1 ? 'dia' : 'dias'} para o evento`
    p.hidden = false
  }
}

// Tudo o que se move acompanha a rolagem: cada seção recebe o próprio progresso, de 0 a 1
const raiz = document.documentElement
const palco = document.querySelector('.palco')
const historia = document.querySelector('.historia')
const portal = document.querySelector('.portal')
const trilho = document.querySelector('.trilho')
const pilula = document.querySelector('.pilula')
const barra = document.querySelector('.barra')
const limite = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const faixa = (x, a, b) => { const t = limite((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const preso = s => { const r = s.getBoundingClientRect(); return limite(-r.top / (r.height - innerHeight)) }
const poe = (s, n, v) => s.style.setProperty(n, v.toFixed(4))

const rolar = () => {
  if (raiz.classList.contains('vivo')) {
    const p = preso(historia)
    palco.dataset.p = p
    palco.toggleAttribute('data-saiu', p > .1)
    poe(palco, '--sai', faixa(p, .015, .1))
    poe(palco, '--fala', limite((p - .11) / .44) * 24)
    poe(palco, '--cala', faixa(p, .6, .64))
    poe(palco, '--entra', faixa(p, .08, .13))
    poe(palco, '--luz', faixa(p, .61, .74))
    poe(palco, '--arte', faixa(p, .74, .79))
    poe(palco, '--conta', faixa(p, .71, .79))
    poe(portal, '--p', preso(portal))
  }
  for (const s of document.querySelectorAll('[data-p]:not(.palco)')) {
    const r = s.getBoundingClientRect()
    poe(s, '--p', limite((innerHeight - r.top) / Math.min(innerHeight, innerHeight * .5 + r.height * .5)))
  }
  for (const m of [pilula, barra]) m.classList.toggle('ver', scrollY > innerHeight * .35)
  const meio = innerHeight / 2
  const topo = a => document.querySelector(a.hash).getBoundingClientRect().top
  for (const m of [pilula, barra.querySelector('nav')]) {
    const aqui = [...m.children].filter(a => topo(a) <= meio).sort((a, b) => topo(b) - topo(a))[0]
    for (const a of m.children) a === aqui ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')
  }
}
let pedido = 0
addEventListener('scroll', () => { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(rolar) }, { passive: true })
addEventListener('resize', rolar)
rolar()

// Atalhos vão direto ao ponto, sem atravessar a página inteira
for (const a of document.querySelectorAll('a[href^="#"]')) {
  a.addEventListener('click', ev => {
    const alvo = document.querySelector(a.hash)
    if (!alvo || ev.metaKey || ev.ctrlKey) return
    ev.preventDefault()
    const ir = () => { alvo.scrollIntoView({ behavior: 'instant' }); rolar() }
    raiz.classList.contains('vivo') && document.startViewTransition ? document.startViewTransition(ir) : ir()
    history.replaceState(null, '', a.hash)
    alvo.tabIndex = -1
    alvo.focus({ preventScroll: true })
  })
}

// Enviar o site para alguém, onde o aparelho permite
const enviar = document.querySelector('[data-enviar]')
if (navigator.share) {
  enviar.hidden = false
  enviar.addEventListener('click', () => navigator.share({ title: document.title, url: location.origin + '/' }).catch(() => {}))
}

// Setas do passeio de fotos
const pista = document.querySelector('.passeio .fixo')
const [volta, segue] = document.querySelectorAll('.setas button')
const anda = s => pista.scrollBy({ left: s * innerWidth * .7, behavior: raiz.classList.contains('vivo') ? 'smooth' : 'instant' })
volta.addEventListener('click', () => anda(-1))
segue.addEventListener('click', () => anda(1))
const pontas = () => {
  volta.disabled = pista.scrollLeft < 8
  segue.disabled = pista.scrollLeft > pista.scrollWidth - pista.clientWidth - 8
}
pista.addEventListener('scroll', pontas, { passive: true })
addEventListener('resize', pontas)
pontas()

// A cena 3D só entra depois que a página está pronta, e nunca em conexão lenta ou com economia de dados
const rede = navigator.connection || {}
const leve = rede.saveData || /2g|3g/.test(rede.effectiveType || '') || navigator.deviceMemory < 2
const semCena = () => raiz.classList.add('sem-cena')
addEventListener('sem-cena', semCena)
if (raiz.classList.contains('vivo')) {
  if (leve) semCena()
  else {
    const chamar = () => {
      const s = document.createElement('script')
      s.src = 'cena.js'
      s.onerror = semCena
      document.head.append(s)
    }
    document.readyState === 'complete' ? chamar() : addEventListener('load', chamar)
  }
}

// As inscrições estão ligadas? Sem resposta, a página fica como está: em breve.
fetch('/api/situacao').then(r => (r.ok ? r.json() : {})).then(s => {
  const e = document.getElementById('estado')
  if (s.inscricoes || s.area) e.textContent = s.inscricoes ? 'abertas' : 'fechadas'
  document.getElementById('ligadas').hidden = !s.inscricoes
  document.getElementById('desligadas').hidden = s.inscricoes || s.area
  document.getElementById('ja-inscrita').hidden = !s.area && !s.inscricoes
}).catch(() => {})
