import { AppData } from './types';

export const getInitialData = (): AppData => {
  return {
    properties: [
      {
        id: 'recanto-do-sol',
        name: 'Recanto do Sol',
        description: 'Um refúgio rústico e acolhedor perfeito para momentos em família ou com amigos. Localizado em uma área cercada por natureza exuberante, o Recanto do Sol oferece total privacidade, silêncio e conforto. Conta com uma área de lazer completa, piscina climatizada, churrasqueira integrada a uma ampla varanda e um belo jardim perfeito para banhos de sol. As acomodações são aconchegantes e oferecem toda a infraestrutura necessária para estadias de fim de semana ou férias prolongadas.',
        location: 'Estrada do Sol Nascente, Km 12 - Atibaia, SP',
        mapCoordinates: { lat: -23.1189, lng: -46.5512 },
        dailyRate: 750,
        images: [
          'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800&auto=format&fit=crop&q=80', // Fachada rústica
          'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=800&auto=format&fit=crop&q=80', // Piscina
          'https://images.unsplash.com/photo-1558904541-efa8c1a68fc6?w=800&auto=format&fit=crop&q=80', // Jardim grande
          'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80', // Varanda/Deck
          'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&auto=format&fit=crop&q=80', // Área da churrasqueira
          'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800&auto=format&fit=crop&q=80', // Quarto casal acolhedor
          'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&auto=format&fit=crop&q=80', // Sala de estar com lareira
          'https://images.unsplash.com/photo-1617806118233-18e1db207f62?w=800&auto=format&fit=crop&q=80', // Cozinha caipira
          'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=800&auto=format&fit=crop&q=80', // Vista da janela de jantar
          'https://images.unsplash.com/photo-1448375240586-882707db888b?w=800&auto=format&fit=crop&q=80', // Bosque de árvores no terreno
          'https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=800&auto=format&fit=crop&q=80', // Quarto de solteiro/beliches
          'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=800&auto=format&fit=crop&q=80', // Banheiro reformado
          'https://images.unsplash.com/photo-1472214222541-d510753a4907?w=800&auto=format&fit=crop&q=80', // Pôr do sol na propriedade
          'https://images.unsplash.com/photo-1584483766114-2cea6facdf57?w=800&auto=format&fit=crop&q=80', // Redário debaixo das árvores
          'https://images.unsplash.com/photo-1533223136449-d3e925b3fa3c?w=800&auto=format&fit=crop&q=80', // Área da fogueira ao ar livre
          'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=800&auto=format&fit=crop&q=80'  // Gramado plano para brincar
        ],
        amenities: ['Piscina Climatizada', 'Churrasqueira', 'Wi-Fi de Alta Velocidade', 'Lareira', 'Redário', 'Fogueira', 'Estacionamento para 8 Carros', 'Permite Pets'],
        maxGuests: 12,
        unavailableDates: ['2026-07-10', '2026-07-11', '2026-07-12', '2026-07-18', '2026-07-19'],
        customRates: {
          '2026-07-24': 950,
          '2026-07-25': 950,
          '2026-07-26': 950,
        },
        brandName: 'Recanto do Sol',
        ownerName: 'Patricia',
        ownerPhoto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop&q=80',
        ownerBio: 'Você já parou para calcular quanto tempo perde organizando agendas, conferindo recebimentos de pedidos, gerando contratos ou gerenciando o estoque do seu brechó online?',
        ownerPhone: '(11) 98888-7777',
        checkInInstructions: 'O check-in inicia às 14:00. O caseiro estará no local para entregar as chaves. Por favor, avise com 1 hora de antecedência sobre o seu horário estimado de chegada para que possamos recebê-los melhor!',
        houseRules: '1. Não é permitido som alto após as 22h (lei do silêncio).\n2. Animais de estimação são bem-vindos, mas favor recolher as fezes.\n3. Proibido fumar dentro da casa.\n4. Por favor, desligue as luzes e o aquecimento da piscina ao sair.',
        bookings: [
          {
            id: 'b-01',
            clientName: 'Mariana Silva',
            clientPhone: '(11) 98888-7777',
            startDate: '2026-07-10',
            endDate: '2026-07-12',
            totalPrice: 1500,
            status: 'confirmed',
            createdAt: '2026-07-02T14:30:00.000Z'
          },
          {
            id: 'b-02',
            clientName: 'Roberto Santos',
            clientPhone: '(11) 97777-6666',
            startDate: '2026-07-18',
            endDate: '2026-07-19',
            totalPrice: 750,
            status: 'confirmed',
            createdAt: '2026-07-04T09:15:00.000Z'
          }
        ],
        reviews: [
          {
            id: 'r-01',
            authorName: 'Ana Paula Goulart',
            rating: 5,
            comment: 'Lugar maravilhoso! A casa estava limpíssima, a piscina é excelente e o visual é inesquecível. O atendimento do proprietário foi muito atencioso. Voltaremos com certeza!',
            createdAt: '2026-06-28T18:22:00.000Z'
          },
          {
            id: 'r-02',
            authorName: 'Lucas Pedrosa',
            rating: 4,
            comment: 'Chácara incrível para descansar. A área verde é muito bem cuidada e a cozinha caipira é uma delícia de usar. O wi-fi oscilou um pouco na área da churrasqueira, mas na casa funcionou perfeitamente.',
            createdAt: '2026-07-01T21:10:00.000Z'
          }
        ],
        chats: [
          {
            id: 'm-01',
            sender: 'client',
            message: 'Olá! Gostaria de saber se a piscina é aquecida mesmo no inverno e se aceitam cachorros grandes.',
            createdAt: '2026-07-05T10:00:00.000Z',
            read: true
          },
          {
            id: 'm-02',
            sender: 'owner',
            message: 'Olá, bom dia! Sim, a piscina possui sistema de aquecimento solar climatizado e aceitamos pets de todos os portes com muito carinho. O quintal é totalmente cercado!',
            createdAt: '2026-07-05T10:15:00.000Z',
            read: true
          },
          {
            id: 'm-03',
            sender: 'client',
            message: 'Que ótimo! Vou conversar com minha família e selecionar as datas no calendário.',
            createdAt: '2026-07-05T10:20:00.000Z',
            read: true
          }
        ]
      },
      {
        id: 'chacara-bella-vista',
        name: 'Chácara Bella Vista',
        description: 'Um refúgio de alto padrão posicionado no topo de uma colina com uma vista panorâmica de tirar o fôlego para as montanhas. A Bella Vista foi planejada para quem não abre mão do requinte, oferecendo uma maravilhosa piscina com borda infinita, salão de jogos totalmente equipado, campo de futebol society privativo, área gourmet de design moderno e ambientes integrados com paredes de vidro para manter a paisagem sempre ao alcance dos olhos.',
        location: 'Alameda das Palmeiras, 450 - Jundiaí, SP',
        mapCoordinates: { lat: -23.1857, lng: -46.8978 },
        dailyRate: 1200,
        images: [
          'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80', // Piscina de borda infinita
          'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800&auto=format&fit=crop&q=80', // Fachada moderna de vidro
          'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80', // Vista panorâmica de montanhas
          'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?w=800&auto=format&fit=crop&q=80', // Sala de estar moderna e integrada
          'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=80', // Salão de jogos / Pebolim / Sinuca
          'https://images.unsplash.com/photo-1542382156909-9ae37b3f56fd?w=800&auto=format&fit=crop&q=80', // Fogo de chão panorâmico
          'https://images.unsplash.com/photo-1556912173-3bb406ef7e77?w=800&auto=format&fit=crop&q=80', // Cozinha gourmet americana
          'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&auto=format&fit=crop&q=80', // Suite master luxuosa
          'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&auto=format&fit=crop&q=80', // Sauna ou SPA
          'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800&auto=format&fit=crop&q=80', // Campo de futebol society
          'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&auto=format&fit=crop&q=80', // Deck de madeira superior com vista
          'https://images.unsplash.com/photo-1574096079513-d8259312b785?w=800&auto=format&fit=crop&q=80', // Bar molhado integrado à piscina
          'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=800&auto=format&fit=crop&q=80', // Suíte hóspedes com vista panorâmica
          'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&auto=format&fit=crop&q=80', // Sala de home theater aconchegante
          'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&auto=format&fit=crop&q=80'  // Espaço de adega para degustação
        ],
        amenities: ['Piscina com Borda Infinita', 'Campo de Futebol Society', 'Salão de Jogos Completo', 'Sauna Seca', 'Área Gourmet Moderna', 'Ar Condicionado em Todas as Suítes', 'Wi-Fi 500 Mega', 'Lareira Externa (Fogo de Chão)', 'Jacuzzi'],
        maxGuests: 16,
        unavailableDates: ['2026-07-24', '2026-07-25', '2026-07-26'],
        customRates: {
          '2026-12-31': 2500, // Reveillon
          '2026-07-25': 1500,
        },
        brandName: 'Bella Vista Premium',
        ownerName: 'Ricardo Mendes',
        ownerPhoto: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&q=80',
        ownerBio: 'Seja muito bem-vindo à Bella Vista! Nosso espaço foi planejado com todo o carinho para proporcionar uma experiência inesquecível de conforto e lazer nas montanhas.',
        ownerPhone: '(11) 99999-8888',
        checkInInstructions: 'O check-in inicia às 15:00. A fechadura é eletrônica, a senha de acesso é o número do seu celular cadastrado na reserva. O caseiro reside no local e estará disponível para qualquer suporte.',
        houseRules: '1. Proibido festas de grande porte sem autorização prévia.\n2. Cuide com copos e garrafas de vidro perto da piscina de borda infinita.\n3. Respeite o horário de silêncio após as 22:00.\n4. Economize água e energia.',
        bookings: [
          {
            id: 'b-03',
            clientName: 'Fernando Alencar',
            clientPhone: '(11) 99999-8888',
            startDate: '2026-07-24',
            endDate: '2026-07-26',
            totalPrice: 2700,
            status: 'confirmed',
            createdAt: '2026-07-01T11:20:00.000Z'
          }
        ],
        reviews: [
          {
            id: 'r-03',
            authorName: 'Gabriela Mendes',
            rating: 5,
            comment: 'Experiência sensacional! A vista é inexplicável, a casa é extremamente moderna e limpa. A jacuzzi e a borda infinita são perfeitas. Recomendo de olhos fechados!',
            createdAt: '2026-06-30T10:00:00.000Z'
          }
        ],
        chats: [
          {
            id: 'm-04',
            sender: 'client',
            message: 'Boa tarde! Qual é a capacidade máxima do campo de futebol e se o caseiro mora na propriedade para auxiliar em caso de dúvidas?',
            createdAt: '2026-07-05T14:10:00.000Z',
            read: true
          },
          {
            id: 'm-05',
            sender: 'owner',
            message: 'Boa tarde, tudo bem? O campo é de society 5 contra 5 perfeitamente confortável. Sim, temos um caseiro super discreto que reside em uma casa de apoio na entrada para garantir segurança e suporte quando necessário.',
            createdAt: '2026-07-05T14:25:00.000Z',
            read: true
          }
        ]
      }
    ]
  };
};
