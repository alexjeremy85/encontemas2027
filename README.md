# 4º Encontemas da Diversidade (2027)

Site do evento, na identidade do kit oficial. HTML simples, sem framework e sem dependências.

- `evento.mjs`: tudo o que muda (datas, tema, preço, vídeos, equipe, fotos). Edite só aqui.
- `pagina.mjs`: a página.
- `estatico/`: estilo, script, fontes, fotos e os arquivos oficiais da marca.
- `cena/`: a cena 3D da abertura. O navegador usa a versão pronta, `estatico/cena.js`.
- `montar.mjs`: gera a pasta `publico/`, que é o que a Vercel publica.

```bash
node montar.mjs
```

## Marca

`emblema.svg`, `marca-fundo-escuro.svg` e `relevo.webp` vêm do kit oficial, e os ícones (`favicon.ico`, `icone-2027-*.png`) foram feitos do emblema. Não altere cores, proporções, a ordem das figuras nem o símbolo de serviço de NA com o ®.

## Cena 3D

Só é preciso refazer `estatico/cena.js` se `cena/` mudar. Em uma pasta fora do repositório:

```bash
npm i three@0.188.0 esbuild && cp CAMINHO/encontemas2027/cena/* . && npx esbuild cena.mjs --bundle --minify --format=iife --target=es2020 --legal-comments=eof --outfile=CAMINHO/encontemas2027/estatico/cena.js
```

A cena entra só depois que a página carregou. Em conexão lenta, com economia de dados ou em aparelho sem força para 3D, o emblema oficial aparece no lugar dela. Quem pede menos movimento vê a página parada.

`estatico/fontes/` tem só as letras usadas em português, para carregar rápido.

## Textos

O tema é "Mais será revelado". O nome do conceito gráfico da marca não aparece no site: ele não é o tema. Os textos usam só termos de NA; citações da literatura são literais.

## Cartaz

`estatico/cartaz-encontemas-2027.jpg` é o arquivo para baixar; `img/cartaz.webp` (1200 px) e `img/cartaz-700.webp` são as versões da página. Se o cartaz mudar, troque os três e confira preço e equipe em `evento.mjs`.

## Vídeos

Ficam no YouTube. A página mostra só uma capa leve; o player carrega depois do clique, então nenhum vídeo passa pela Vercel.
Para trocar, cole o id do YouTube em `videos`, no `evento.mjs`. Vídeo de retrospectiva sem id não aparece.

## Inscrições

Liga e desliga na página `/administracao`, com a senha do encargo de Inscrições, sem publicar o site de novo:

- **Desligadas**: ninguém se inscreve. Quem já se inscreveu continua vendo e pagando. É assim que o site começa, e é assim que fica se a planilha não responder.
- **Em teste**: só quem entrou na página da equipe vê o formulário. O pagamento é de verdade, R$ 1,00 por parcela. As inscrições ficam marcadas como teste e fora das contagens.
- **Ligadas**: o formulário aparece para todo mundo.

A posição fica na aba Configuração da planilha. O resto do site espera até 20 segundos para perceber a mudança.

- `paginas.mjs`, `estatico/*.js` e `estatico/formulario.css`: as telas `/inscricao`, `/minha-inscricao` e `/administracao`.
- `api/`: as rotas. `servidor/`: as regras. Valor, vagas, parcelas e pagamento são sempre decididos no servidor.
- `servidor/abas.mjs`: as abas e colunas da planilha. O site encontra as colunas pelo nome do título.
- Um pagamento só vale depois da consulta ao próprio PagBank. O aviso recebido só diz qual pedido consultar.
- Quem paga dá baixa sempre na parcela aberta mais antiga.

Testes, sem rede e sem chaves:

```bash
npm test
```

Site completo neste computador, com Google e PagBank simulados:

```bash
node testes/servidor.mjs
```

### Variáveis de ambiente (Vercel, Settings, Environment Variables)

Chaves e senhas nunca entram neste repositório. Só as de Production são necessárias. Se usar Preview, ponha lá a conta de teste do PagBank e outra planilha.

| Nome | Para quê |
| --- | --- |
| `PAGBANK_ENV` | `sandbox` em Preview, `production` em Production. O site recusa a mistura. |
| `PAGBANK_TOKEN` | Token do PagBank do mesmo ambiente |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Conta de serviço que grava na planilha |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | O código da planilha, que fica no endereço dela |
| `SEGREDO_DO_SITE` | Texto aleatório de 32 letras ou mais |
| `SENHA_INSCRICOES`, `SENHA_COORDENACAO`, `SENHA_TESOURARIA` | Entrada da equipe, 10 letras ou mais |
| `CRON_SECRET` | Protege a conferência diária |
| `PAGBANK_EDI_USUARIO`, `PAGBANK_EDI_TOKEN` | Extrato oficial, opcional |
