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

## Inscrições e parcelas

Desligadas. O formulário, o PIX e a área de parcelas ainda não foram construídos.
Chaves e senhas nunca entram neste repositório: ficam nas variáveis de ambiente da Vercel.
