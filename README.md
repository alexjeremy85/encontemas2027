# 4º Encontemas da Diversidade (2027)

Site do evento, na identidade "Lugar na roda". HTML simples, sem framework e sem dependências.

- `evento.mjs`: tudo o que muda (datas, tema, preço, vídeos, equipe, fotos). Edite só aqui.
- `pagina.mjs`: a página.
- `estatico/`: estilo, script, fontes, fotos e os arquivos oficiais da marca.
- `montar.mjs`: gera a pasta `publico/`, que é o que a Vercel publica.

```bash
node montar.mjs
```

## Marca

`roda.svg`, `marca-fundo-escuro.svg`, `icone.svg` e `relevo.webp` vêm do kit oficial. Não altere cores, proporções, a ordem das figuras nem o símbolo de serviço de NA com o ®.

## Vídeos

Ficam no YouTube. A página mostra só uma capa leve; o player carrega depois do clique, então nenhum vídeo passa pela Vercel.
Para trocar, cole o id do YouTube em `videos`, no `evento.mjs`. Vídeo de retrospectiva sem id não aparece.

## Inscrições e parcelas

Desligadas. O formulário, o PIX e a área de parcelas ainda não foram construídos.
Chaves e senhas nunca entram neste repositório: ficam nas variáveis de ambiente da Vercel.
