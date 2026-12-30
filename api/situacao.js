// O que a página inicial pergunta: as inscrições estão ligadas? A Vercel guarda a resposta por 20 segundos;
// o navegador não guarda, para a mudança da chave aparecer logo.
import { responder } from '../servidor/http.mjs'
import { situacaoPublica } from '../servidor/registro.mjs'

export const GET = async () => responder(await situacaoPublica(), 200, { 'cache-control': 'no-store', 'vercel-cdn-cache-control': 'max-age=20' })
