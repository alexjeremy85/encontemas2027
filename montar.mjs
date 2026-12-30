// Gera a pasta publico/, que é o que a Vercel publica.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import evento from './evento.mjs'
import pagina, { limites, lugar } from './pagina.mjs'
import { administracao, formulario, minhaInscricao } from './paginas.mjs'

// No endereço oficial vale o que está no evento.mjs. Na prévia da Vercel e com MODO_TESTE=1 tudo aparece aberto.
const teste = process.env.VERCEL_ENV === 'preview' || process.env.MODO_TESTE === '1'
const abertas = teste || evento.inscricoes_abertas
const area = abertas || evento.parcelas_abertas

rmSync('publico', { recursive: true, force: true })
mkdirSync('publico')
cpSync('estatico', 'publico', { recursive: true })
writeFileSync('publico/index.html', pagina(evento, abertas))

// Fechada, cada página só leva para a parte de inscrições do site
const fechada = '<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Inscrições</title><meta http-equiv="refresh" content="0;url=/#inscricoes"><a href="/#inscricoes">Ir para o site</a>'
writeFileSync('publico/inscricao.html', abertas ? formulario(evento, teste) : fechada)
writeFileSync('publico/minha-inscricao.html', area ? minhaInscricao(evento, teste, abertas) : fechada)
writeFileSync('publico/administracao.html', area ? administracao(evento, teste) : fechada)
if (area) cpSync('servidor/calculo.mjs', 'publico/calculo.js')
else for (const f of ['formulario.css', 'inscricao.js', 'pagamento.js', 'minha-inscricao.js', 'administracao.js', 'comum.js']) rmSync('publico/' + f, { force: true })

const [inicio, fim] = limites(evento)
const texto = t => t.replace(/[\\;,]/g, '\\$&')
writeFileSync(`publico/encontemas-${evento.ano}.ics`, [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Encontemas//PT', 'BEGIN:VEVENT',
  `UID:encontemas-${evento.ano}@encontemas-diversida.de`, `DTSTAMP:${evento.ano}0101T000000Z`,
  `DTSTART;VALUE=DATE:${inicio}`, `DTEND;VALUE=DATE:${fim}`,
  `SUMMARY:${texto(`${evento.edicao} ${evento.nome}`)}`, `LOCATION:${texto(lugar(evento))}`, `URL:${evento.endereco_site}`,
  'END:VEVENT', 'END:VCALENDAR', '',
].join('\r\n'))
console.log(`site montado em publico/, inscrições ${abertas ? 'abertas' : 'fechadas'}${teste ? ' (modo de teste)' : ''}`)
