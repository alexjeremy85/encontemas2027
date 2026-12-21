# 4º Encontemas da Diversidade (2027)

Site do evento. HTML simples, sem framework e sem dependências.

- `evento.mjs`: tudo o que muda (datas, preço, vídeos, equipe, fotos, modelo escolhido). Edite só aqui.
- `modelos/`: os três modelos de página (`a` Revelação, `b` Tinta, `c` Bandeira). Só o escolhido em `evento.mjs` vai ao ar.
- `partes.mjs`: pedaços comuns aos três.
- `estatico/`: imagens, fontes, estilo e script comuns.
- `montar.mjs`: gera a pasta `publico/`, que é o que a Vercel publica.

```bash
node montar.mjs
```

Para comparar os três modelos em `previas/a`, `previas/b` e `previas/c`:

```bash
node montar.mjs --previas
```

## Vídeos

Ficam no YouTube. A página mostra só uma capa leve; o player carrega depois do clique, então nenhum vídeo passa pela Vercel.
Para trocar, cole o id do YouTube em `videos`, no `evento.mjs`.

## Inscrições e parcelas

Desligadas. O formulário, o PIX e a área de parcelas ainda não foram construídos.
Chaves e senhas nunca entram neste repositório: ficam nas variáveis de ambiente da Vercel.
