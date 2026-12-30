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

// As doze figuras chegam à roda uma por vez quando ela entra na tela
const roda = document.querySelector('.roda')
if (roda && !matchMedia('(prefers-reduced-motion:reduce)').matches && roda.getBoundingClientRect().top > innerHeight * .8) {
  roda.classList.add('espera')
  const olhar = new IntersectionObserver(([x]) => {
    if (!x.isIntersecting) return
    roda.classList.replace('espera', 'chega')
    olhar.disconnect()
  }, { threshold: .35 })
  olhar.observe(roda)
}
