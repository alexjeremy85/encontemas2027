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
  let atual = 0
  const mostrar = i => {
    atual = (i + fotos.length) % fotos.length
    const mini = fotos[atual].querySelector('img')
    const img = caixa.querySelector('img')
    img.src = fotos[atual].dataset.grande
    img.alt = mini.alt
    caixa.querySelector('p').textContent = mini.alt
  }
  // a miniatura cresce até virar a foto grande, onde o navegador permite
  const mudar = f => document.startViewTransition && document.documentElement.classList.contains('vivo') ? document.startViewTransition(f) : f()
  fotos.forEach((b, i) => b.addEventListener('click', () => {
    const mini = b.querySelector('img')
    mini.style.viewTransitionName = 'foto'
    mudar(() => { mini.style.viewTransitionName = ''; mostrar(i); caixa.showModal() })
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
const passeio = document.querySelector('.passeio')
const trilho = document.querySelector('.trilho')
const pilula = document.querySelector('.pilula')
const limite = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const faixa = (x, a, b) => { const t = limite((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const preso = s => { const r = s.getBoundingClientRect(); return limite(-r.top / (r.height - innerHeight)) }
const mede = matchMedia('(min-width:861px)')
const poe = (s, n, v) => s.style.setProperty(n, v.toFixed(4))

const rolar = () => {
  if (raiz.classList.contains('vivo')) {
    const p = preso(historia)
    palco.dataset.p = p
    poe(palco, '--sai', faixa(p, .015, .1))
    poe(palco, '--fala', limite((p - .11) / .44) * 24)
    poe(palco, '--cala', faixa(p, .6, .64))
    poe(palco, '--entra', faixa(p, .08, .13))
    poe(palco, '--luz', faixa(p, .61, .74))
    poe(palco, '--arte', faixa(p, .74, .79))
    poe(palco, '--conta', faixa(p, .71, .79))
    poe(portal, '--p', preso(portal))
    if (mede.matches) {
      const sobra = trilho.scrollWidth - innerWidth
      trilho.style.setProperty('--anda', -preso(passeio) * sobra + 'px')
    } else trilho.style.removeProperty('--anda')
  }
  for (const s of document.querySelectorAll('[data-p]:not(.palco)')) {
    const r = s.getBoundingClientRect()
    poe(s, '--p', limite((innerHeight - r.top) / (innerHeight * .5 + r.height * .5)))
  }
  pilula.classList.toggle('ver', scrollY > innerHeight * .5)
  const meio = innerHeight / 2
  for (const a of pilula.children) {
    const alvo = document.querySelector(a.hash), prox = a.nextElementSibling && document.querySelector(a.nextElementSibling.hash)
    const aqui = alvo.getBoundingClientRect().top <= meio && !(prox && prox.getBoundingClientRect().top <= meio)
    aqui ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')
  }
}
const medir = () => {
  passeio.style.height = raiz.classList.contains('vivo') && mede.matches ? trilho.scrollWidth - innerWidth + innerHeight + 'px' : ''
  rolar()
}
let pedido = 0
addEventListener('scroll', () => { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(rolar) }, { passive: true })
addEventListener('resize', medir)
addEventListener('load', medir)
medir()

// Quem navega pelo teclado leva o passeio junto
trilho.addEventListener('focusin', ev => {
  if (!raiz.classList.contains('vivo') || !mede.matches || !ev.target.matches(':focus-visible')) return
  trilho.parentElement.scrollLeft = 0
  const f = ev.target.closest('figure')
  scrollTo({ top: passeio.offsetTop + limite(f.offsetLeft - innerWidth / 3, 0, trilho.scrollWidth - innerWidth), behavior: 'instant' })
})
