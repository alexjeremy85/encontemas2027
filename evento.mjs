// Tudo o que muda de um ano para o outro fica aqui. Nenhuma outra página repete estes dados.
export default {
  endereco_site: 'https://www.encontemas-diversida.de',
  edicao: '4º',
  nome: 'Encontemas da Diversidade',
  tema: 'Mais será revelado',

  dias: [
    { numero: '3', semana: 'sexta' },
    { numero: '4', semana: 'sábado' },
    { numero: '5', semana: 'domingo' },
  ],
  mes: 'dezembro',
  ano: '2027',
  comeca_em: '2027-12-03',
  termina_em: '2027-12-05',

  local: 'Terra do Saber',
  cidade: 'Cajamar, SP',
  rua: 'Rua Alencar Martins, S/N, Aldeia Ivoturucaia',
  cep: '07811-060',
  referencia: 'Km 38 da Rodovia Anhanguera',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Acampamento+Terra+do+Saber+Cajamar',
  // leste e sul: quilômetros em linha reta a partir do local, só para desenhar o mapa
  distancias: [
    { de: 'Aeroporto de Guarulhos (GRU)', sigla: 'GRU', km: 40, tempo: '45 min', min: 45, leste: 37, sul: 8, cor: '#ff681b' },
    { de: 'Rodoviária do Tietê', sigla: 'Tietê', km: 45, tempo: '50 min', min: 50, leste: 21, sul: 17, cor: '#00b5b9' },
    { de: 'Aeroporto de Congonhas (CGH)', sigla: 'CGH', km: 55, tempo: '1 h', min: 60, leste: 18, sul: 30, cor: '#8c37eb' },
    { de: 'Aeroporto de Viracopos (VCP)', sigla: 'VCP', km: 75, tempo: '1h15', min: 75, leste: -31, sul: -39, cor: '#f62692' },
  ],

  // Como está no cartaz. Vazio = a página não mostra valor nenhum.
  preco: 'R$ 450,00 à vista',
  preco_condicao: 'com opções de parcelamento',
  cartaz: 'cartaz-encontemas-2027.jpg',

  // Só valem no endereço oficial. Na prévia da Vercel e nos testes tudo aparece aberto, sem cobrança de verdade.
  inscricoes_abertas: false,
  parcelas_abertas: false,

  inscricao: {
    valor: 450, // em reais; é daqui que o servidor calcula toda cobrança
    limite: 300, // ao chegar neste número o formulário fecha
    pix_parcelas: 11,
    ultima_parcela: '2027-11', // nenhuma parcela vence depois deste mês
    dias_vencimento: [5, 10, 15, 20, 25],
    cartao_parcelas: 12,
    // Tarifas do cartão, repassadas a quem escolhe pagar assim. Conferir em PagBank > Taxas.
    cartao_taxa: 0.0499,
    cartao_fixo: 0.40,
  },

  // Os vídeos ficam no YouTube e só carregam quando a pessoa clica: não gastam banda da Vercel.
  // O id é o trecho depois de "v=" ou de "youtu.be/". Vazio = a seção não aparece.
  videos: {
    retrospectiva: { id: '', titulo: 'Como foi o 3º Encontemas', capa: 'img/video-2026.webp' },
    espaco: { id: '1vukl_hRHek', titulo: 'Conheça o Terra do Saber', capa: 'img/g/piscina.webp' },
  },

  // Nesta ordem na página. O telefone vira o link do WhatsApp.
  equipe: [
    { encargo: 'Coordenação do evento', nome: 'Agatha M.', fone: '(13) 99642-1985' },
    { encargo: 'Tesouraria', nome: 'Gustavo N.', fone: '(11) 95970-0094' },
    { encargo: 'Inscrições', nome: 'Alex – SP', fone: '(11) 95132-9984' },
  ],

  // Os textos do site usam só termos de NA. A citação é literal, do Livreto Branco (na.org, PB1500).
  citacao: {
    abre: 'Qualquer pessoa pode juntar-se a nós,',
    segue: 'independente da idade, raça, identidade sexual, crença, religião ou falta de religião.',
    fonte: 'Livreto Branco, Narcóticos Anônimos',
  },
  sobre: 'O Encontemas da Diversidade é um evento de Narcóticos Anônimos de interesse especial LGBTQIAPN+, que celebra e reforça a importância da diversidade na irmandade.',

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
