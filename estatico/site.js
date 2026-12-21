// Vídeo: a capa é uma imagem leve; o player do YouTube só entra na página depois do clique.
for (const a of document.querySelectorAll('[data-video]')) {
  a.addEventListener('click', ev => {
    if (ev.metaKey || ev.ctrlKey || document.documentElement.dataset.previa) return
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
  fotos.forEach((b, i) => b.addEventListener('click', () => { mostrar(i); caixa.showModal() }))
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
    p.innerHTML = `<b>${dias}</b> ${dias === 1 ? 'dia' : 'dias'} para o encontro`
    p.hidden = false
  }
}

// Fila de fotos que anda para o lado
for (const b of document.querySelectorAll('[data-rolar]')) {
  const fila = document.getElementById(b.dataset.fila)
  b.addEventListener('click', () => fila.scrollBy({ left: +b.dataset.rolar * fila.clientWidth * .8, behavior: 'smooth' }))
}

// Modelo A: a cor aparece em volta do olho, segue o ponteiro e se completa ao rolar a página
const olho = document.querySelector('.olho')
if (olho) {
  const cor = olho.querySelector('.cor')
  const parado = matchMedia('(prefers-reduced-motion:reduce)').matches
  const raio = () => parado ? 150 : 34 + Math.min(1, scrollY / (innerHeight * .55)) * 116
  const pintar = () => cor.style.setProperty('--r', raio() + '%')
  pintar()
  addEventListener('scroll', pintar, { passive: true })
  if (!parado) olho.addEventListener('pointermove', ev => {
    const r = olho.getBoundingClientRect()
    cor.style.setProperty('--x', (ev.clientX - r.left) / r.width * 100 + '%')
    cor.style.setProperty('--y', (ev.clientY - r.top) / r.height * 100 + '%')
  })
  const vista = new IntersectionObserver(es => es.forEach(x => x.target.classList.toggle('acesa', x.isIntersecting)), { rootMargin: '-25% -10% -25% -10%' })
  document.querySelectorAll('.fila figure, .larga').forEach(f => vista.observe(f))
}

// Modelo B: tocar no cartaz joga tinta
const tela = document.querySelector('canvas.respingos')
if (tela) {
  const cores = ['#e5173f', '#ff7a00', '#ffd000', '#1f9d3a', '#1577d2', '#6a1fb5', '#e0218a']
  const c = tela.getContext('2d')
  let n = 0
  const ajustar = () => { tela.width = tela.clientWidth; tela.height = tela.clientHeight }
  ajustar()
  let largura = innerWidth
  addEventListener('resize', () => { if (innerWidth !== largura) { largura = innerWidth; ajustar() } })
  const bola = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
  tela.parentElement.addEventListener('click', ev => {
    if (ev.target.closest('a,button')) return
    const q = tela.getBoundingClientRect(), x = ev.clientX - q.left, y = ev.clientY - q.top
    const R = 26 + Math.random() * 34
    c.fillStyle = cores[n++ % cores.length]
    c.globalAlpha = .85
    for (let i = 0; i < 9; i++) bola(x + (Math.random() - .5) * R, y + (Math.random() - .5) * R, R * (.4 + Math.random() * .4))
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * 7, d = R * (1 + Math.random() * 2.6), g = Math.max(1, R * .22 * (1 - d / (R * 4)) * (0.5 + Math.random()))
      bola(x + Math.cos(a) * d, y + Math.sin(a) * d, g)
      if (i % 4 === 0) { c.lineWidth = g; c.strokeStyle = c.fillStyle; c.beginPath(); c.moveTo(x + Math.cos(a) * R * .5, y + Math.sin(a) * R * .5); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); c.stroke() }
    }
  })
}
