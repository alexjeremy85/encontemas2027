// Gera a pasta publico/, que é o que a Vercel publica.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import evento from './evento.mjs'
import pagina, { limites, lugar } from './pagina.mjs'
import { administracao, formulario, minhaInscricao } from './paginas.mjs'

// A prévia da Vercel usa a conta de teste do PagBank. Ligar e desligar as inscrições é na página da equipe, sem publicar de novo.
const teste = process.env.VERCEL_ENV === 'preview' || process.env.MODO_TESTE === '1'

rmSync('publico', { recursive: true, force: true })
mkdirSync('publico')
cpSync('estatico', 'publico', { recursive: true })
writeFileSync('publico/index.html', pagina(evento))

writeFileSync('publico/inscricao.html', formulario(evento, teste))
writeFileSync('publico/minha-inscricao.html', minhaInscricao(evento, teste))
writeFileSync('publico/administracao.html', administracao(evento, teste))
cpSync('servidor/calculo.mjs', 'publico/calculo.js')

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
