export interface MapCoordinates {
  lat: number;
  lng: number;
}

export interface Booking {
  id: string;
  clientName: string;
  clientPhone: string;
  clientBirthDate?: string;
  clientCpf?: string;
  clientEmail?: string;
  clientAddress?: string;
  clientCity?: string;
  clientState?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface Review {
  id: string;
  authorName: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'client' | 'owner';
  message: string;
  createdAt: string;
  read: boolean;
}

export interface Property {
  id: string; // Slug, e.g. "recanto-do-sol"
  name: string;
  description: string;
  location: string; // Address text
  mapCoordinates: MapCoordinates;
  dailyRate: number; // Default daily rate in BRL
  images: string[]; // List of 15 to 20 image URLs
  amenities: string[]; // E.g., ['Piscina', 'Churrasqueira', 'Wi-Fi']
  maxGuests: number;
  unavailableDates: string[]; // YYYY-MM-DD format
  isActive?: boolean; // Deactivation capability
  customRates: Record<string, number>; // YYYY-MM-DD -> rate
  bookings: Booking[];
  reviews: Review[];
  chats: ChatMessage[];
  minimumNights?: number; // Minimum nights required to reserve
  checkInInstructions?: string;
  houseRules?: string;
  brandName?: string;
  ownerName?: string;
  ownerPhoto?: string;
  ownerBio?: string;
  ownerPhone?: string;
  visibleItems?: Record<string, boolean>;
  customCategoryItems?: Record<string, { key: string; label: string }[]>;
  weekendRate?: number;
  holidayRate?: number;
  cleaningFee?: number;
  expenses?: {
    id: string;
    description: string;
    value: number;
    date: string;
    category: string;
  }[];
}

export interface AppData {
  properties: Property[];
}

export interface AmenityItem {
  key: string;
  label: string;
}

export interface AmenityGroup {
  category: string;
  items: AmenityItem[];
}

export const AMENITY_GROUPS: AmenityGroup[] = [
  {
    category: "Vista Cênica",
    items: [
      { key: "vista_piscina", label: "Vista para a piscina" },
      { key: "vista_vale", label: "Vista para o vale" },
      { key: "vista_lago", label: "Vista para o lago" }
    ]
  },
  {
    category: "Banheiro",
    items: [
      { key: "agua_quente", label: "Água quente" },
      { key: "secador", label: "Secador de cabelo" }
    ]
  },
  {
    category: "Quarto e Lavanderia",
    items: [
      { key: "cabides", label: "Cabides" },
      { key: "roupa_cama", label: "Roupa de cama" },
      { key: "ferro", label: "Ferro de passar" }
    ]
  },
  {
    category: "Entretenimento",
    items: [
      { key: "wifi", label: "Wi-Fi" },
      { key: "tv_cabo", label: "HDTV com canais premium" },
      { key: "mesa_sinuca", label: "Mesa de sinuca" },
      { key: "conexao_ethernet", label: "Conexão Internet" }
    ]
  },
  {
    category: "Aquecimento e Resfriamento",
    items: [
      { key: "ar_condicionado", label: "Ar-condicionado" },
      { key: "aquecedor", label: "Aquecedor" }
    ]
  },
  {
    category: "Segurança da Casa",
    items: [
      { key: "cameras_seguranca", label: "Câmeras de segurança externas na propriedade" }
    ]
  },
  {
    category: "Cozinha e Refeições",
    items: [
      { key: "cozinha", label: "Cozinha completa para os hóspedes" },
      { key: "geladeira", label: "Geladeira" },
      { key: "freezer", label: "Freezer" },
      { key: "microondas", label: "Micro-ondas" },
      { key: "fogao", label: "Fogão" },
      { key: "forno", label: "Forno" },
      { key: "churrasqueira_utensilios", label: "Utensílios de churrasco" },
      { key: "louças_talheres", label: "Pratos e talheres" }
    ]
  },
  {
    category: "Área Externa",
    items: [
      { key: "varanda_quintal", label: "Varanda ou quintal compartilhado" },
      { key: "quintal_privado", label: "Quintal privado" },
      { key: "moveis_externos", label: "Móveis externos" }
    ]
  },
  {
    category: "Estacionamento e Instalações",
    items: [
      { key: "estacionamento", label: "Estacionamento gratuito na propriedade" },
      { key: "piscina_privada", label: "Piscina privada" },
      { key: "jacuzzi_privada", label: "Jacuzzi / Ofurô privado" }
    ]
  },
  {
    category: "Serviços",
    items: [
      { key: "permite_pets", label: "Permite animais de estimação" },
      { key: "permite_fumar", label: "Permite fumar no local" }
    ]
  }
];

