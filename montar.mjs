// Monta o site. "node montar.mjs" gera publico/ só com o modelo escolhido em evento.mjs.
// "node montar.mjs --previas" gera previas/a, previas/b e previas/c para comparação.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import evento from './evento.mjs'

if (evento.inscricoes_abertas || evento.parcelas_abertas) {
  throw new Error('O formulário e a área de parcelas ainda não existem neste site. Mantenha as duas opções em false no evento.mjs.')
}

async function montar(modelo, pasta, previa) {
  const { default: pagina } = await import(`./modelos/${modelo}.mjs`)
  rmSync(pasta, { recursive: true, force: true })
  mkdirSync(pasta, { recursive: true })
  cpSync('estatico', pasta, { recursive: true, filter: f => !/compartilhar-/.test(f) })
  cpSync(`modelos/${modelo}.css`, `${pasta}/estilo.css`)
  const og = `estatico/img/compartilhar-${modelo}.jpg`
  if (existsSync(og)) cpSync(og, `${pasta}/img/compartilhar.jpg`)
  writeFileSync(`${pasta}/index.html`, previa ? pagina(evento).replace('<html ', '<html data-previa="1" ') : pagina(evento))
  console.log(`modelo ${modelo} -> ${pasta}/`)
}

if (process.argv.includes('--previas')) {
  for (const m of ['a', 'b', 'c']) await montar(m, `previas/${m}`, true)
} else {
  await montar(evento.modelo, 'publico')
}
