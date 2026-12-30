// Tudo o que muda de um ano para o outro fica aqui. Nenhuma outra página repete estes dados.
export default {
  endereco_site: 'https://www.encontemas-diversida.de',
  edicao: '4º',
  nome: 'Encontemas da Diversidade',
  frase: 'Doze abraços em torno de uma mensagem de recuperação',
  // Tema da edição: vazio enquanto a comissão não confirmar. Preenchido, aparece na abertura.
  tema: '',

  dias: [
    { numero: '3', semana: 'sexta' },
    { numero: '4', semana: 'sábado' },
    { numero: '5', semana: 'domingo' },
  ],
  mes: 'dezembro',
  ano: '2027',
  comeca_em: '2027-12-03',

  local: 'Terra do Saber',
  cidade: 'Cajamar, SP',
  rua: 'Rua Alencar Martins, S/N, Aldeia Ivoturucaia',
  cep: '07811-060',
  referencia: 'Km 38 da Rodovia Anhanguera',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Acampamento+Terra+do+Saber+Cajamar',
  distancias: [
    ['Aeroporto de Guarulhos (GRU)', '40 km', '45 min'],
    ['Rodoviária do Tietê', '45 km', '50 min'],
    ['Aeroporto de Congonhas (CGH)', '55 km', '1 h'],
    ['Aeroporto de Viracopos (VCP)', '75 km', '1h15'],
  ],

  // Ainda não definido. Vazio = a página não mostra valor nenhum.
  preco: '',
  preco_condicao: '',

  // Continuam desligadas. Formulário, PIX e área de parcelas ainda não foram construídos:
  // a montagem para com erro se alguém ligar antes da hora.
  inscricoes_abertas: false,
  parcelas_abertas: false,

  // Os vídeos ficam no YouTube e só carregam quando a pessoa clica: não gastam banda da Vercel.
  // O id é o trecho depois de "v=" ou de "youtu.be/". Vazio = a seção não aparece.
  videos: {
    retrospectiva: { id: '', titulo: 'Como foi o 3º Encontemas', capa: 'img/video-2026.webp' },
    espaco: { id: '1vukl_hRHek', titulo: 'Conheça o Terra do Saber', capa: 'img/g/piscina.webp' },
  },

  equipe: [
    ['Coordenação', 'Servidor/a/e'],
    ['Tesouraria', 'Servidor/a/e'],
  ],

  sobre: [
    'O Encontemas da Diversidade é um evento de Narcóticos Anônimos de interesse especial LGBTQIAPN+, que celebra e reforça a importância da diversidade na irmandade.',
    'Qualquer adicto, independentemente de cor, identidade sexual, gênero, religiosidade ou qualquer outro fator, pode encontrar aqui acolhimento, identificação e uma nova maneira de viver, sem julgamento.',
  ],

  roda: [
    'As doze figuras têm o mesmo tamanho e lembram as Doze Tradições. De braços unidos, elas deixam o símbolo de serviço de NA livre no centro.',
    'O rosa, o azul-claro, o preto e o marrom se juntam ao arco-íris. Onde os braços se encontram, as cores se misturam sem esconder ninguém.',
  ],

  // arquivo em estatico/img/g, legenda, largura, altura
  fotos_fora: [
    ['vista-aerea', 'O espaço visto do morro', 900, 675],
    ['piscina', 'Piscina adulto e infantil', 900, 675],
    ['lago-pesca', 'Lago', 675, 900],
    ['area-externa', 'Área externa', 836, 627],
    ['casa-colonial', 'Casa colonial', 900, 506],
    ['casa-sede', 'Casa sede', 836, 627],
    ['quadra', 'Gramado', 900, 675],
    ['volei-grama', 'Vôlei na grama', 900, 675],
    ['area-aberta', 'Área aberta', 627, 836],
    ['vista-cima', 'As duas unidades vistas de cima', 660, 371],
  ],
  fotos_dentro: [
    ['alojamento', 'Alojamento', 900, 506],
    ['refeitorio', 'Refeitório', 627, 836],
    ['salao-jogos', 'Salão de jogos', 627, 836],
    ['suites-privativas', 'Suítes privativas', 627, 836],
    ['suites-standard', 'Suítes standard', 627, 836],
    ['banheiro-suite', 'Banheiro da suíte', 675, 900],
    ['banheiro-alojamento', 'Banheiro do alojamento', 900, 675],
  ],
}
