// Gera a pasta publico/, que é o que a Vercel publica.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import evento from './evento.mjs'
import pagina from './pagina.mjs'

if (evento.inscricoes_abertas || evento.parcelas_abertas) {
  throw new Error('O formulário e a área de parcelas ainda não existem neste site. Mantenha as duas opções em false no evento.mjs.')
}

rmSync('publico', { recursive: true, force: true })
mkdirSync('publico')
cpSync('estatico', 'publico', { recursive: true })
writeFileSync('publico/index.html', pagina(evento))
console.log('site montado em publico/')
