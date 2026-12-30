// Gera a pasta publico/, que é o que a Vercel publica.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import evento from './evento.mjs'
import pagina, { limites, lugar } from './pagina.mjs'

if (evento.inscricoes_abertas || evento.parcelas_abertas) {
  throw new Error('O formulário e a área de parcelas ainda não existem neste site. Mantenha as duas opções em false no evento.mjs.')
}

rmSync('publico', { recursive: true, force: true })
mkdirSync('publico')
cpSync('estatico', 'publico', { recursive: true })
writeFileSync('publico/index.html', pagina(evento))

const [inicio, fim] = limites(evento)
const texto = t => t.replace(/[\\;,]/g, '\\$&')
writeFileSync(`publico/encontemas-${evento.ano}.ics`, [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Encontemas//PT', 'BEGIN:VEVENT',
  `UID:encontemas-${evento.ano}@encontemas-diversida.de`, `DTSTAMP:${evento.ano}0101T000000Z`,
  `DTSTART;VALUE=DATE:${inicio}`, `DTEND;VALUE=DATE:${fim}`,
  `SUMMARY:${texto(`${evento.edicao} ${evento.nome}`)}`, `LOCATION:${texto(lugar(evento))}`, `URL:${evento.endereco_site}`,
  'END:VEVENT', 'END:VCALENDAR', '',
].join('\r\n'))
console.log('site montado em publico/')
