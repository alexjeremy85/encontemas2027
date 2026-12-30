// As doze figuras do emblema oficial, em papel e luz. Os contornos e as cores vêm de figuras.json,
// extraído de estatico/img/emblema.svg sem mudança. Quando as doze chegam ao lugar, a arte oficial
// em relevo entra exatamente por cima. Depois de editar, gere estatico/cena.js (ver README).
import {
  AmbientLight, CanvasTexture, DirectionalLight, ExtrudeGeometry, Group, MathUtils, Mesh, MeshStandardMaterial,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, RepeatWrapping, Scene, ShadowMaterial, Shape,
  SRGBColorSpace, Vector2, WebGLRenderer,
} from 'three'
import dados from './figuras.json'

const palco = document.querySelector('.palco')
const tela = document.querySelector('.cena')
const arte = document.querySelector('.relevo')
const raiz = document.documentElement
const rad = Math.PI / 180
const { clamp, smoothstep, lerp } = MathUtils

const contorno = d => {
  const s = new Shape(), n = d.match(/[MCSLZ]|-?[\d.]+/g)
  let i = 0, cmd, x = 0, y = 0, cx = 0, cy = 0
  const v = () => +n[i++]
  while (i < n.length) {
    if (/[MCSLZ]/.test(n[i])) cmd = n[i++]
    if (cmd === 'Z') break
    if (cmd === 'M') { x = v(); y = v(); s.moveTo(x, -y); cmd = 'L' }
    else if (cmd === 'L') { x = v(); y = v(); s.lineTo(x, -y) }
    else {
      const a = cmd === 'C' ? [v(), v()] : [2 * x - cx, 2 * y - cy]
      cx = v(); cy = v(); x = v(); y = v()
      s.bezierCurveTo(a[0], -a[1], cx, -cy, x, -y)
    }
  }
  return s
}

// Coordenadas da textura = coordenadas do desenho, para o degradê cair no lugar certo
const X0 = -75, Y0 = 140, L = 150, A = 140
const uv = (v, i) => new Vector2((v[i * 3] - X0) / L, (v[i * 3 + 1] - Y0) / A)
const mapa = {
  generateTopUV: (g, v, a, b, c) => [uv(v, a), uv(v, b), uv(v, c)],
  generateSideWallUV: (g, v, a, b, c, d) => [uv(v, a), uv(v, b), uv(v, c), uv(v, d)],
}
const volume = (forma, altura) => new ExtrudeGeometry(forma, {
  depth: altura, curveSegments: 22, bevelEnabled: true, bevelThickness: 2.4, bevelSize: 2, bevelOffset: -2, bevelSegments: 3, UVGenerator: mapa,
})

const pintura = pinta => {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = c.height = 128
  g.setTransform(128 / L, 0, 0, 128 / A, -X0 * 128 / L, (Y0 + A) * 128 / A)
  g.fillStyle = pinta(g)
  g.fillRect(X0, -Y0 - A, L, A)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}
const degrade = ([[x1, y1, x2, y2], cores]) => g => {
  const d = g.createLinearGradient(x1, y1, x2, y2)
  cores.forEach(([o, c]) => d.addColorStop(o, c))
  return d
}

const fibra = () => {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = c.height = 256
  g.fillStyle = '#808080'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 9000; i++) {
    const t = Math.random() * 6.3
    const x = Math.random() * 256, y = Math.random() * 256, k = 1 + Math.random() * 4
    g.strokeStyle = Math.random() > .5 ? '#ffffff1c' : '#0000001c'
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * k, y + Math.sin(t) * k); g.stroke()
  }
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(1.5, 1.5)
  return t
}

const iniciar = () => {
  const r = new WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true })
  // placa de vídeo simulada: a cena só atrapalharia
  const g = r.getContext(), info = g.getExtension('WEBGL_debug_renderer_info')
  if (info && /swiftshader|llvmpipe|basic render|software/i.test(g.getParameter(info.UNMASKED_RENDERER_WEBGL))) throw new Error('sem placa')
  r.shadowMap.enabled = true
  r.shadowMap.type = PCFShadowMap
  const cena = new Scene(), camera = new PerspectiveCamera(32, 1, 10, 9000)

  cena.add(new AmbientLight('#fff', 1.5))
  const sol = new DirectionalLight('#fff6ea', 2.1)
  sol.castShadow = true
  sol.shadow.mapSize.setScalar(innerWidth < 861 ? 1024 : 2048)
  sol.shadow.radius = 5
  sol.shadow.bias = -.0004
  sol.shadow.normalBias = .6
  cena.add(sol, sol.target)
  const rosa = new PointLight('#ff5fa8', 0, 0, 0), azul = new PointLight('#6f7bff', 0, 0, 0)
  cena.add(rosa, azul)

  const chao = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ color: '#3a1c12', opacity: 0 }))
  chao.receiveShadow = true
  cena.add(chao)

  const papel = fibra()
  const material = map => new MeshStandardMaterial({ map, bumpMap: papel, bumpScale: 9, roughness: .9 })
  const bola = new Shape().absarc(0, 241, 32, 0, Math.PI * 2)
  const gFita = volume(contorno(dados.fita), 9), gElo = volume(contorno(dados.elo), 9), gBola = volume(bola, 14)
  const roda = new Group()
  cena.add(roda)

  const figuras = dados.figuras.map((f, i) => {
    const ang = -30 + 30 * i, a = ang * rad
    const alvo = [Math.sin(a) * 205, Math.cos(a) * 205]
    const dentro = new Group(), fora = new Group()
    const fita = new Mesh(gFita, material(pintura(degrade(f.fita))))
    const elo = new Mesh(gElo, material(pintura(degrade(f.elo))))
    const cabeca = new Mesh(gBola, material(pintura(() => f.cabeca)))
    elo.rotation.z = 15 * rad
    elo.position.z = 11
    dentro.add(fita, elo, cabeca)
    dentro.children.forEach(m => { m.castShadow = m.receiveShadow = true })
    dentro.rotation.z = -a
    dentro.position.set(-alvo[0], -alvo[1], 0)
    fora.add(dentro)
    roda.add(fora)
    const s = n => Math.sin(i * 12.9898 + n * 78.233)
    // quem chega primeiro é a figura laranja, no alto; as outras seguem no sentido do relógio
    return { fora, alvo, a, s, vez: (i + 11) % 12 }
  })

  let nitidez = 2, w, h, dist, k, k0, cx, cy
  const medir = () => {
    w = palco.clientWidth; h = palco.clientHeight
    r.setPixelRatio(Math.min(devicePixelRatio, nitidez, w < 861 ? 1.75 : 2))
    r.setSize(w, h, false)
    dist = h / 2 / Math.tan(16 * rad)
    camera.aspect = w / h; camera.position.z = dist; camera.far = dist * 2; camera.updateProjectionMatrix()
    // a roda montada coincide com a arte em relevo (1254 px, centro em 626 x 460, escala 1,418)
    const lado = arte.offsetWidth
    k = lado * 1.418 / 1254
    cx = arte.offsetLeft + lado * .4995 - w / 2
    cy = h / 2 - arte.offsetTop - lado * .3668
    k0 = w < h ? .64 * Math.min(Math.sqrt(w / 390), h / 844) : h / 900 * 1.15
    chao.scale.set(w * 1.6, h * 1.6, 1)
    const m = Math.max(w, h) * .62, c = sol.shadow.camera
    c.left = c.bottom = -m; c.right = c.top = m; c.near = dist * .4; c.far = dist * 2.2; c.updateProjectionMatrix()
  }
  medir()
  new ResizeObserver(medir).observe(palco)

  const alvoLuz = { x: 0, y: 0 }, luz = { x: 0, y: 0 }
  addEventListener('pointermove', ev => { alvoLuz.x = ev.clientX / innerWidth * 2 - 1; alvoLuz.y = 1 - ev.clientY / innerHeight * 2 }, { passive: true })

  // Mede os primeiros quadros: aparelho lento perde sombra e nitidez; se ainda assim travar, a cena sai
  let nivel = 0, quadros = 0, soma = 0
  const vigiar = ms => {
    if (nivel > 1 || ms > 400) return
    soma += ms
    if (++quadros < 40) return
    if (soma / quadros > (nivel ? 55 : 37)) {
      nivel++
      if (nivel === 1) { nitidez = 1; r.shadowMap.enabled = false; cena.traverse(o => o.material && (o.material.needsUpdate = true)); medir() }
      else { acabou = true; r.dispose(); dispatchEvent(new Event('sem-cena')) }
    }
    quadros = soma = 0
  }

  let p = -1, inicio = 0, antes = 0, acabou = false, visivel = true
  new IntersectionObserver(([x]) => { visivel = x.isIntersecting; if (visivel) requestAnimationFrame(quadro) }).observe(palco)
  let pedido = false
  const quadro = agora => {
    pedido = false
    if (!visivel || acabou) return
    if (!inicio) inicio = agora
    else if (p < .84 && document.visibilityState === 'visible') vigiar(agora - antes)
    const real = +palco.dataset.p || 0
    // mesmo ritmo em qualquer aparelho, rápido ou lento
    const passo = Math.min((agora - antes) / 1000, .25)
    antes = agora
    p = p < 0 ? real : p + (real - p) * (1 - Math.exp(-passo * 10))
    const t = agora / 1000, abre = clamp((agora - inicio) / 2200, 0, 1)
    luz.x += (alvoLuz.x - luz.x) * .06; luz.y += (alvoLuz.y - luz.y) * .06

    const acesa = smoothstep(p, .62, .7), solta = 1 - smoothstep(p, .5, .64)
    sol.position.set((-.42 + luz.x * .5 * solta) * dist, (.62 + luz.y * .4 * solta) * dist, dist * .95)
    sol.intensity = lerp(2.05, 1.9, acesa)
    rosa.intensity = 1.7 * (1 - acesa); azul.intensity = 1.5 * (1 - acesa)
    rosa.position.set(-w * .7, -h * .5, 160); azul.position.set(w * .7, h * .1, 120)
    chao.material.opacity = acesa * .42
    chao.position.z = lerp(-120, -2, 1 - solta)
    roda.rotation.set(-luz.y * .07 * solta, luz.x * .1 * solta, 0)

    const junta = smoothstep(p, .03, .14)
    if (p < .84) for (const { fora, alvo, a, s, vez } of figuras) {
      const e = smoothstep(p, .12 + vez * .03, .27 + vez * .03), livre = 1 - e
      const sai = 1 - (1 - clamp(abre * 1.5 - vez * .04, 0, 1)) ** 4
      const emPe = w < h, larg = emPe ? .53 : .49, alt = emPe ? .45 : .46
      const x0 = (Math.sin(a) * larg + s(1) * .025 + (emPe ? (vez === 4 ? .05 : 0) : { 6: .07, 7: .13, 8: -.065, 9: -.025, 10: -.05 }[vez] || 0)) * w * sai, y0 = (Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (emPe ? .5 : 1) * alt + s(2) * .02 + (!emPe && vez === 7 ? -.06 : 0)) * h * sai
      // quem ainda espera abre espaço para o texto
      const xe = cx + Math.sin(a) * (emPe ? .44 : .25) * w, ye = cy + Math.cos(a) * (emPe ? .25 : .43) * h
      const z0 = (s(3) * .12 + .06) * dist * sai
      const flutua = livre * sai
      // perto do ponteiro, elas dão passagem
      const dx = lerp(x0, xe, junta) - luz.x * w / 2, dy = lerp(y0, ye, junta) - luz.y * h / 2
      const f = Math.exp(-(dx * dx + dy * dy) / (h * h * .05)) * flutua * h * .07 / (Math.hypot(dx, dy) + 1)
      const foge = [dx * f, dy * f]
      fora.position.set(
        lerp(lerp(x0, xe, junta), cx + alvo[0] * k, e) + foge[0] + Math.sin(t * .5 + a * 2) * 12 * flutua,
        lerp(lerp(y0, ye, junta), cy + alvo[1] * k, e) + foge[1] + Math.cos(t * .42 + a * 3) * 14 * flutua,
        lerp(z0 * (1 - junta * .7), 0, e) + Math.sin(e * Math.PI) * dist * .14)
      fora.scale.setScalar(lerp(k0 * (.5 + .5 * sai) * (1 - junta * .25), k, e))
      fora.rotation.set(
        (s(4) * .75 + Math.sin(t * .4 + a) * .22) * livre,
        (s(5) * .85 + Math.cos(t * .36 + a) * .25) * livre,
        (s(6) * .9 + Math.sin(t * .2 + a) * .15) * livre + (1 - sai) * 2)
    }
    if (p < .84) r.render(cena, camera)
    if (!pedido) { pedido = true; requestAnimationFrame(quadro) }
  }
  raiz.classList.add('cena-pronta')
}

try { iniciar() } catch { dispatchEvent(new Event('sem-cena')) }
