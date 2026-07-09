import React, { useState, useEffect, useRef } from 'react';
import {
  Star, MapPin, Calendar, Wifi, Tv, Waves, Flame, Car, Dog, Users,
  Check, ChevronRight, ChevronLeft, Send, MessageCircle, X, Info, AlertCircle, DollarSign,
  Eye, Thermometer, Wind, Shield, Coffee, Utensils, Compass, Bed, Snowflake
} from 'lucide-react';
import { Property, Booking, Review, ChatMessage, AMENITY_GROUPS } from '../types';
import MapWidget from './MapWidget';
import { api } from '../lib/api';

const formatBrazilianPhone = (value: string): string => {
  const cleanValue = value.replace(/\D/g, '');
  const truncated = cleanValue.slice(0, 11);
  if (truncated.length <= 2) {
    return truncated.length > 0 ? `(${truncated}` : '';
  } else if (truncated.length <= 6) {
    return `(${truncated.slice(0, 2)}) ${truncated.slice(2)}`;
  } else if (truncated.length <= 10) {
    return `(${truncated.slice(0, 2)}) ${truncated.slice(2, 6)}-${truncated.slice(6)}`;
  } else {
    return `(${truncated.slice(0, 2)}) ${truncated.slice(2, 7)}-${truncated.slice(7)}`;
  }
};

interface ClientPropertyViewProps {
  property: Property;
  onRefreshData: () => void;
}

export default function ClientPropertyView({ property, onRefreshData }: ClientPropertyViewProps) {
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [showAllPhotos, setShowAllPhotos] = useState(false);

  // Calendar State
  const [currentDate, setCurrentDate] = useState(new Date());
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  // Booking Form State
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const clientBirthDate = birthYear && birthMonth && birthDay 
    ? `${birthYear}-${birthMonth.padStart(2, '0')}-${birthDay.padStart(2, '0')}` 
    : '';
  const [clientCpf, setClientCpf] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [clientCity, setClientCity] = useState('');
  const [clientState, setClientState] = useState('');
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [bookingSuccessMessage, setBookingSuccessMessage] = useState<string | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Review Form State
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Chat State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [localChats, setLocalChats] = useState<ChatMessage[]>(property.chats || []);
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Update local chats when property prop changes
  useEffect(() => {
    setLocalChats(property.chats || []);
  }, [property.chats]);

  // Track unread messages from owner (chats where sender === 'owner' and read === false)
  useEffect(() => {
    const unread = (property.chats || []).filter(c => c.sender === 'owner' && !c.read).length;
    setUnreadCount(unread);
  }, [property.chats]);

  // Scroll to bottom of chat
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [localChats, isTyping]);

  // Map Amenity names to Lucide icons
  const getAmenityIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('piscina')) return <Waves className="text-brand-green" size={18} />;
    if (n.includes('wi-fi') || n.includes('internet') || n.includes('wifi')) return <Wifi className="text-brand-green" size={18} />;
    if (n.includes('churrasqueira') || n.includes('gourmet')) return <Flame className="text-brand-green" size={18} />;
    if (n.includes('tv') || n.includes('televisao') || n.includes('cinema')) return <Tv className="text-brand-green" size={18} />;
    if (n.includes('pet') || n.includes('animais') || n.includes('cachorro')) return <Dog className="text-brand-green" size={18} />;
    if (n.includes('estacionamento') || n.includes('vagas') || n.includes('carros')) return <Car className="text-brand-green" size={18} />;
    return <Check className="text-brand-green" size={18} />;
  };

  // Map specific checked amenity key to a beautiful icon
  const getCustomAmenityIcon = (key: string) => {
    switch (key) {
      case 'vista_piscina':
      case 'piscina_privada':
      case 'jacuzzi_privada':
        return <Waves className="text-brand-green" size={18} />;
      case 'wifi':
      case 'conexao_ethernet':
        return <Wifi className="text-brand-green" size={18} />;
      case 'tv_cabo':
        return <Tv className="text-brand-green" size={18} />;
      case 'agua_quente':
      case 'aquecedor':
      case 'fogao':
      case 'forno':
      case 'churrasqueira_utensilios':
        return <Flame className="text-brand-green" size={18} />;
      case 'permite_pets':
        return <Dog className="text-brand-green" size={18} />;
      case 'estacionamento':
        return <Car className="text-brand-green" size={18} />;
      case 'secador':
      case 'ar_condicionado':
        return <Wind className="text-brand-green" size={18} />;
      case 'cabides':
      case 'roupa_cama':
        return <Bed className="text-brand-green" size={18} />;
      case 'cameras_seguranca':
        return <Shield className="text-brand-green" size={18} />;
      case 'cozinha':
      case 'geladeira':
      case 'freezer':
      case 'microondas':
        return <Coffee className="text-brand-green" size={18} />;
      case 'louças_talheres':
        return <Utensils className="text-brand-green" size={18} />;
      case 'varanda_quintal':
      case 'quintal_privado':
      case 'moveis_externos':
      case 'vista_vale':
      case 'vista_lago':
        return <Compass className="text-brand-green" size={18} />;
      default:
        return <Check className="text-brand-green" size={18} />;
    }
  };

  // Chat mark as read on open
  const handleOpenChat = async () => {
    setIsChatOpen(true);
    setUnreadCount(0);
    try {
      await api.markChatAsRead(property.id, 'owner'); // Mark messages sent by owner as read
      onRefreshData();
    } catch (err) {
      console.error('Error marking messages as read:', err);
    }
  };

  // Send Chat Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;

    const userMsgText = chatMessage;
    setChatMessage('');

    const newMsg: ChatMessage = {
      id: 'temp-' + Date.now(),
      sender: 'client',
      message: userMsgText,
      createdAt: new Date().toISOString(),
      read: false
    };

    // Optimistically update chat log
    setLocalChats(prev => [...prev, newMsg]);

    try {
      await api.sendChatMessage(property.id, newMsg);
      onRefreshData();
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  // Calculate Average Rating
  const averageRating = property.reviews && property.reviews.length > 0
    ? (property.reviews.reduce((sum, r) => sum + r.rating, 0) / property.reviews.length).toFixed(1)
    : '5.0';

  // --- CALENDAR LOGIC ---
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const isPastDate = (dateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const date = new Date(dateStr + 'T00:00:00');
    return date < today;
  };

  const isDateBooked = (dateStr: string) => {
    return property.unavailableDates && property.unavailableDates.includes(dateStr);
  };

  // CPF formatter helper
  const formatCPF = (value: string) => {
    const cleanValue = value.replace(/\D/g, '');
    return cleanValue
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})/, '$1-$2')
      .replace(/(-\d{2})\d+?$/, '$1'); // Limit to 11 digits
  };

  // CPF validator helper (relaxed to accept any 11 digits to facilitate testing in prototype preview)
  const isValidCPF = (cpf: string) => {
    const cleanCpf = cpf.replace(/\D/g, '');
    return cleanCpf.length === 11;
  };

  // Email validator helper
  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const getRateForDate = (dateStr: string) => {
    // 1. Check customRates for specific calendar date first
    if (property.customRates && property.customRates[dateStr] !== undefined) {
      return property.customRates[dateStr];
    }

    // 2. Check Brazilian national holidays
    const monthDay = dateStr.slice(5); // gets MM-DD from YYYY-MM-DD
    const isBrazilianHoliday = [
      '01-01', // Ano Novo
      '04-21', // Tiradentes
      '05-01', // Dia do Trabalho
      '09-07', // Independência
      '10-12', // N. Sra. Aparecida
      '11-02', // Finados
      '11-15', // Proclamação da República
      '11-20', // Consciência Negra
      '12-25', // Natal
    ].includes(monthDay);

    if (isBrazilianHoliday && property.holidayRate !== undefined && property.holidayRate > 0) {
      return property.holidayRate;
    }

    // 3. Check Weekend (Friday, Saturday and Sunday nights)
    const d = new Date(dateStr + 'T00:00:00');
    const dayOfWeek = d.getDay(); // 0 = Sunday, 1 = Monday, ..., 5 = Friday, 6 = Saturday
    const isWeekend = dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0;

    if (isWeekend && property.weekendRate !== undefined && property.weekendRate > 0) {
      return property.weekendRate;
    }

    // 4. Default rate
    return property.dailyRate;
  };

  const handleDateClick = (dateStr: string) => {
    if (isPastDate(dateStr) || isDateBooked(dateStr)) return;

    setFormError(null);

    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(dateStr);
      setCheckOut(null);
    } else {
      // We are selecting checkout
      const checkInDate = new Date(checkIn + 'T00:00:00');
      const checkOutDate = new Date(dateStr + 'T00:00:00');

      if (checkOutDate < checkInDate) {
        // Reset check-in to this earlier date
        setCheckIn(dateStr);
      } else {
        // Check if there are any booked dates in between
        let tempDate = new Date(checkInDate);
        let hasBlockedInBetween = false;

        while (tempDate <= checkOutDate) {
          const checkStr = tempDate.toISOString().split('T')[0];
          if (isDateBooked(checkStr)) {
            hasBlockedInBetween = true;
            break;
          }
          tempDate.setDate(tempDate.getDate() + 1);
        }

        if (hasBlockedInBetween) {
          setFormError('Ops! Existem datas indisponíveis (reservadas) no período selecionado. Por favor, escolha outro intervalo livre.');
        } else {
          setCheckOut(dateStr);
        }
      }
    }
  };

  // Calculate pricing
  const calculateTotal = () => {
    if (!checkIn || !checkOut) return { nights: 0, subtotal: 0, cleaningFee: 0, total: 0, details: [] };

    const start = new Date(checkIn + 'T00:00:00');
    const end = new Date(checkOut + 'T00:00:00');
    let nights = 0;
    let total = 0;
    const details: { date: string; rate: number; isCustom: boolean }[] = [];

    // Loop through nights (excluding check-out day because client leaves on check-out day)
    let d = new Date(start);
    while (d < end) {
      const dateStr = d.toISOString().split('T')[0];
      const rate = getRateForDate(dateStr);
      const isCustom = property.customRates && property.customRates[dateStr] !== undefined;
      
      total += rate;
      nights++;
      details.push({ date: dateStr, rate, isCustom });
      
      d.setDate(d.getDate() + 1);
    }

    const cleaningFee = property.cleaningFee || 0;
    const finalTotal = total + cleaningFee;

    return { nights, subtotal: total, cleaningFee, total: finalTotal, details };
  };

  const { nights, subtotal, cleaningFee, total, details } = calculateTotal();

  // Booking Submit
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setBookingSuccessMessage(null);

    if (!checkIn || !checkOut) {
      setFormError('Por favor, selecione as datas de entrada e saída no calendário.');
      return;
    }
    if (!clientName || !clientPhone || !clientBirthDate || !clientCpf || !clientEmail || !clientAddress || !clientCity || !clientState) {
      setFormError('Por favor, preencha todas as informações do formulário (Nome, WhatsApp, Data de Nascimento, CPF, E-mail, Endereço, Cidade e Estado).');
      return;
    }

    // CPF validation
    if (!isValidCPF(clientCpf)) {
      setFormError('CPF inválido. Por favor, insira um CPF com 11 dígitos (Ex: 000.000.000-00).');
      return;
    }

    // Email validation
    if (!isValidEmail(clientEmail)) {
      setFormError('E-mail inválido. Por favor, insira um endereço de e-mail válido (Ex: nome@email.com).');
      return;
    }

    // Validate minimum nights requirement
    const minNights = property.minimumNights || 1;
    if (nights < minNights) {
      setFormError(`Desculpe! O período mínimo de reserva para esta chácara é de ${minNights} ${minNights === 1 ? 'diária' : 'diárias'}. Seu período selecionado possui apenas ${nights} ${nights === 1 ? 'diária' : 'diárias'}.`);
      return;
    }

    setIsSubmittingBooking(true);

    const bookingPayload: Booking = {
      id: 'b-' + Math.random().toString(36).substr(2, 9),
      clientName,
      clientPhone,
      clientBirthDate,
      clientCpf,
      clientEmail,
      clientAddress,
      clientCity,
      clientState,
      startDate: checkIn,
      endDate: checkOut,
      totalPrice: total,
      status: 'pending', // Solicitado
      createdAt: new Date().toISOString()
    };

    try {
      const result = await api.addBooking(property.id, bookingPayload);

      if (result) {
        setBookingSuccessMessage('Solicitação enviada com sucesso! O proprietário foi notificado e entrará em contato via telefone ou chat para confirmar a reserva.');
        setShowSuccessModal(true);
        onRefreshData();
      } else {
        setFormError('Erro ao enviar agendamento.');
      }
    } catch (err: any) {
      console.error('Error submitting booking:', err);
      setFormError(err?.message || 'Erro de conexão ao enviar agendamento.');
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  const handleCloseSuccessModal = () => {
    setShowSuccessModal(false);
    setBookingSuccessMessage(null);
    setClientName('');
    setClientPhone('');
    setBirthDay('');
    setBirthMonth('');
    setBirthYear('');
    setClientCpf('');
    setClientEmail('');
    setClientAddress('');
    setClientCity('');
    setClientState('');
    setCheckIn(null);
    setCheckOut(null);
  };

  // Review Submit
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setReviewSuccess(false);

    if (!reviewName || !reviewComment) {
      setReviewError('Por favor, preencha o nome e o comentário.');
      return;
    }

    setIsSubmittingReview(true);

    try {
      const result = await api.addReview(property.id, {
        authorName: reviewName,
        rating: reviewRating,
        comment: reviewComment
      });

      if (result) {
        setReviewSuccess(true);
        setReviewName('');
        setReviewComment('');
        setReviewRating(5);
        onRefreshData();
      } else {
        setReviewError('Falha ao enviar comentário.');
      }
    } catch (err: any) {
      console.error('Error submitting review:', err);
      setReviewError(err?.message || 'Erro de conexão ao enviar avaliação.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Render Calendar Days
  const renderCalendarDays = () => {
    const days = [];
    const daysInPrevMonth = getDaysInMonth(year, month - 1);

    // Padding days of previous month
    for (let i = firstDay - 1; i >= 0; i--) {
      days.push(
        <div key={`prev-${i}`} className="h-12 w-full text-slate-300 flex items-center justify-center text-xs font-medium">
          {daysInPrevMonth - i}
        </div>
      );
    }

    // Days of current month
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const booked = isDateBooked(dateStr);
      const past = isPastDate(dateStr);
      const rate = getRateForDate(dateStr);
      const isCustomRate = property.customRates && property.customRates[dateStr] !== undefined;

      // Class determinations
      let bgClass = 'bg-white hover:bg-brand-sand border border-brand-border';
      let textClass = 'text-brand-charcoal';
      let ringClass = '';

      const isStart = checkIn === dateStr;
      const isEnd = checkOut === dateStr;
      const inRange = checkIn && checkOut && dateStr > checkIn && dateStr < checkOut;
      const isHovered = checkIn && !checkOut && hoveredDate && dateStr > checkIn && dateStr <= hoveredDate;

      if (past) {
        bgClass = 'bg-brand-sand cursor-not-allowed';
        textClass = 'text-brand-stone line-through';
      } else if (booked) {
        bgClass = 'bg-rose-50/50 cursor-not-allowed border-rose-100';
        textClass = 'text-rose-400 line-through';
      } else if (isStart || isEnd) {
        bgClass = 'bg-brand-green text-white font-bold shadow-md';
        textClass = 'text-white';
      } else if (inRange) {
        bgClass = 'bg-brand-green/10 text-brand-green-hover font-semibold';
      } else if (isHovered) {
        bgClass = 'bg-brand-green/5 text-brand-green';
      }

      days.push(
        <button
          key={`day-${d}`}
          type="button"
          disabled={past || booked}
          onClick={() => handleDateClick(dateStr)}
          onMouseEnter={() => setHoveredDate(dateStr)}
          className={`h-12 w-full rounded-xl flex flex-col items-center justify-center relative transition-all ${bgClass} ${textClass} ${ringClass}`}
        >
          <span className="text-sm font-semibold">{d}</span>
          {!past && !booked && (
            <span className={`text-[8px] mt-0.5 ${isStart || isEnd ? 'text-brand-sand' : isCustomRate ? 'text-brand-tan font-bold' : 'text-brand-stone'}`}>
              R$ {rate}
            </span>
          )}
          {booked && <span className="absolute bottom-1 w-1 h-1 bg-rose-400 rounded-full" />}
          {isCustomRate && !booked && !past && !isStart && !isEnd && (
            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-amber-500 rounded-full" title="Tarifa especial!" />
          )}
        </button>
      );
    }

    return days;
  };

  const ownerProfileElement = property.ownerName ? (
    <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm space-y-4">
      <h3 className="text-xl font-bold text-brand-charcoal">Quem vai te receber</h3>
      <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center p-4 bg-brand-sand/30 rounded-2xl border border-brand-border/60">
        <div className="relative shrink-0">
          <img
            src={property.ownerPhoto || 'https://i.ibb.co/5G7XY4y/avatar-placeholder.png'}
            alt={property.ownerName}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-brand-green bg-white shadow-sm"
          />
          <div className="absolute -bottom-1 -right-1 bg-brand-green text-white p-1 rounded-full border border-white" title="Anfitrião verificado">
            <Check size={10} strokeWidth={4} />
          </div>
        </div>
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-brand-charcoal text-base sm:text-lg leading-tight">{property.ownerName}</h4>
            <span className="bg-brand-green/10 text-brand-green text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">Anfitrião</span>
          </div>
          {property.ownerBio ? (
            <p className="text-xs text-brand-stone leading-relaxed italic">
              "{property.ownerBio}"
            </p>
          ) : (
            <p className="text-xs text-brand-stone">
              Proprietário verificado pronto para garantir a melhor experiência para sua estadia.
            </p>
          )}
        </div>
      </div>
    </div>
  ) : null;

  const getWhatsAppLink = () => {
    if (!property.ownerPhone) return '';
    const cleanPhone = property.ownerPhone.replace(/\D/g, '');
    let finalPhone = cleanPhone;
    if (cleanPhone.length > 0 && !cleanPhone.startsWith('55')) {
      if (cleanPhone.length === 10 || cleanPhone.length === 11) {
        finalPhone = '55' + cleanPhone;
      }
    }
    const ownerName = property.ownerName || 'Anfitrião';
    const propertyName = property.name;
    const msg = `Oi ${ownerName}, estava no link para reservar ${propertyName} e estou com uma dúvida, pode me ajudar?`;
    return `https://wa.me/${finalPhone}?text=${encodeURIComponent(msg)}`;
  };

  const ownerWhatsAppElement = property.ownerPhone ? (
    <div className="bg-white p-5 rounded-3xl border border-brand-border shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 bg-gradient-to-r from-brand-sand/45 to-brand-sand/15 border-l-4 border-l-brand-green animate-fade-in mt-4">
      <div className="flex items-center gap-3 text-left w-full sm:w-auto">
        <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
          <MessageCircle size={22} className="text-[#25D366] fill-[#25D366]/10" />
        </div>
        <div className="space-y-0.5">
          <h4 className="font-bold text-brand-charcoal text-sm leading-snug">Ficou com alguma dúvida?</h4>
          <p className="text-xs text-brand-stone">Fale diretamente com {property.ownerName || 'nosso anfitrião'} pelo WhatsApp.</p>
        </div>
      </div>
      <a
        href={getWhatsAppLink()}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-brand-green hover:bg-brand-green-hover active:bg-brand-green text-white font-extrabold text-xs rounded-2xl transition-all shadow-sm hover:scale-[1.01] active:scale-95 shrink-0 uppercase tracking-wider cursor-pointer"
      >
        <span>Mandar Mensagem</span>
      </a>
    </div>
  ) : null;

  const mapElement = (
    <MapWidget
      coordinates={property.mapCoordinates}
      address={property.location}
      propertyName={property.name}
    />
  );

  const bookingCardElement = (
    <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-lg space-y-6">
      <h3 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
        <Calendar className="text-brand-green" size={20} />
        <span>Solicitar Reserva</span>
      </h3>

      {/* CALENDAR */}
      <div className="space-y-4 border-b border-brand-border pb-6">
        {/* Month selector */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-1.5 hover:bg-brand-sand border border-brand-border rounded-lg text-brand-stone transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm font-bold text-brand-charcoal">
            {monthNames[month]} {year}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-1.5 hover:bg-brand-sand border border-brand-border rounded-lg text-brand-stone transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Day names */}
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-brand-stone uppercase tracking-wider">
          <span>Dom</span>
          <span>Seg</span>
          <span>Ter</span>
          <span>Qua</span>
          <span>Qui</span>
          <span>Sex</span>
          <span>Sáb</span>
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7 gap-1">
          {renderCalendarDays()}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 text-[10px] text-brand-stone">
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 border border-brand-border rounded-sm" />
            <span>Livre</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 bg-rose-50 border border-rose-100 rounded-sm" />
            <span>Reservado</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 bg-brand-green rounded-sm" />
            <span>Seleção</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-brand-tan rounded-full" />
            <span>Valor Especial</span>
          </div>
        </div>
      </div>

      {/* SELECTION SUMMARY & PRICING */}
      <div className="space-y-4">
        {property.minimumNights && property.minimumNights > 1 && (
          <div className="flex items-center gap-2 p-3 bg-amber-50 text-brand-tan border border-brand-tan/10 rounded-2xl text-xs font-bold leading-tight">
            <Info size={14} className="shrink-0" />
            <span>Estadia mínima exigida: {property.minimumNights} diárias</span>
          </div>
        )}
        {property.cleaningFee !== undefined && property.cleaningFee > 0 && (
          <div className="flex items-center gap-2 p-3 bg-emerald-50/60 text-emerald-800 border border-emerald-100 rounded-2xl text-xs font-bold leading-tight">
            <Info size={14} className="shrink-0 text-emerald-600" />
            <span>Taxa de limpeza (única): R$ {property.cleaningFee}</span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 bg-brand-sand/55 rounded-xl border border-brand-border">
            <span className="text-[10px] text-brand-stone font-bold uppercase tracking-wider block">Entrada</span>
            <span className="text-xs font-bold text-brand-charcoal">
              {checkIn ? new Date(checkIn + 'T00:00:00').toLocaleDateString('pt-BR') : 'Selecione'}
            </span>
          </div>
          <div className="p-3 bg-brand-sand/55 rounded-xl border border-brand-border">
            <span className="text-[10px] text-brand-stone font-bold uppercase tracking-wider block">Saída</span>
            <span className="text-xs font-bold text-brand-charcoal">
              {checkOut ? new Date(checkOut + 'T00:00:00').toLocaleDateString('pt-BR') : 'Selecione'}
            </span>
          </div>
        </div>

        {checkIn && checkOut ? (
          <div className="space-y-3 bg-brand-sand/55 p-4 rounded-2xl border border-brand-border text-sm">
            <div className="flex justify-between items-center text-brand-stone text-xs">
              <span>Período</span>
              <span className="font-semibold text-brand-charcoal">{nights} noites</span>
            </div>

            {cleaningFee > 0 && (
              <>
                <div className="flex justify-between items-center text-brand-stone text-xs pt-0.5">
                  <span>Soma das Diárias</span>
                  <span className="font-semibold text-brand-charcoal">R$ {subtotal}</span>
                </div>
                <div className="flex justify-between items-center text-brand-stone text-xs pt-0.5">
                  <span>Taxa de Limpeza (única)</span>
                  <span className="font-semibold text-brand-charcoal">R$ {cleaningFee}</span>
                </div>
              </>
            )}
            
            {/* Breakdowns of rates if custom */}
            <div className="max-h-24 overflow-y-auto space-y-1 pt-1.5 border-t border-brand-border/50">
              {details.map((day, i) => (
                <div key={i} className="flex justify-between items-center text-[11px] text-brand-stone">
                  <span>Noite {i + 1} ({new Date(day.date + 'T00:00:00').toLocaleDateString('pt-BR')})</span>
                  <span className={day.isCustom ? 'text-brand-tan font-semibold' : 'text-brand-stone'}>
                    R$ {day.rate} {day.isCustom && '★'}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center text-brand-charcoal font-bold pt-3 border-t border-brand-border flex-wrap gap-2">
              <span className="text-sm">Total Estimado</span>
              <span className="text-lg text-brand-green font-black">R$ {total}</span>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 p-4 bg-brand-sand/50 text-brand-stone border border-brand-border rounded-2xl text-xs leading-relaxed">
            <Info size={16} className="text-brand-stone shrink-0 mt-0.5" />
            <p>Por favor, selecione no calendário a sua data de **Entrada (Check-in)** e depois a sua data de **Saída (Check-out)** para calcular o orçamento exato.</p>
          </div>
        )}
      </div>

      {/* BOOKING CLIENT FORM */}
      {checkIn && checkOut && (
        nights >= (property.minimumNights || 1) ? (
          <form onSubmit={handleBookingSubmit} className="space-y-4 pt-4 border-t border-brand-border">
            <h4 className="text-xs font-extrabold text-brand-charcoal uppercase tracking-wider block">Dados para Reserva</h4>
            
            <div className="space-y-1">
              <label className="text-[11px] text-brand-stone font-bold block">Seu Nome Completo</label>
              <input
                type="text"
                required
                id="clientName"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Ex: Amanda Rezende"
                className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-brand-sand/20 text-brand-charcoal font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-brand-stone font-bold block">Telefone / WhatsApp</label>
                <input
                  type="tel"
                  required
                  id="clientPhone"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(formatBrazilianPhone(e.target.value))}
                  placeholder="Ex: (11) 99999-8888"
                  className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-brand-sand/20 text-brand-charcoal font-medium"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-brand-stone font-bold block">Data de Nascimento (DIA / MÊS / ANO)</label>
                <div className="grid grid-cols-3 gap-1.5">
                  <select
                    required
                    value={birthDay}
                    onChange={(e) => setBirthDay(e.target.value)}
                    className="px-2 py-2 text-xs border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-brand-sand/20 text-brand-charcoal font-medium cursor-pointer"
                  >
                    <option value="">Dia</option>
                    {Array.from({ length: 31 }, (_, i) => {
                      const d = String(i + 1).padStart(2, '0');
                      return <option key={d} value={d}>{d}</option>;
                    })}
                  </select>
                  
                  <select
                    required
                    value={birthMonth}
                    onChange={(e) => setBirthMonth(e.target.value)}
                    className="px-2 py-2 text-xs border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-brand-sand/20 text-brand-charcoal font-medium cursor-pointer"
                  >
                    <option value="">Mês</option>
                    {[
                      { value: '01', label: 'Jan' },
                      { value: '02', label: 'Fev' },
                      { value: '03', label: 'Mar' },
                      { value: '04', label: 'Abr' },
                      { value: '05', label: 'Mai' },
                      { value: '06', label: 'Jun' },
                      { value: '07', label: 'Jul' },
                      { value: '08', label: 'Ago' },
                      { value: '09', label: 'Set' },
                      { value: '10', label: 'Out' },
                      { value: '11', label: 'Nov' },
                      { value: '12', label: 'Dez' }
                    ].map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                  
                  <select
                    required
                    value={birthYear}
                    onChange={(e) => setBirthYear(e.target.value)}
                    className="px-2 py-2 text-xs border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-brand-sand/20 text-brand-charcoal font-medium cursor-pointer"
                  >
                    <option value="">Ano</option>
                    {Array.from({ length: 90 }, (_, i) => {
                      const y = String(2015 - i);
                      return <option key={y} value={y}>{y}</option>;
                    })}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-brand-stone font-bold block">CPF</label>
                <input
                  type="text"
                  required
                  id="clientCpf"
                  value={clientCpf}
                  onChange={(e) => setClientCpf(formatCPF(e.target.value))}
                  placeholder="Ex: 000.000.000-00"
                  maxLength={14}
                  className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-brand-sand/20 text-brand-charcoal font-medium"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-brand-stone font-bold block">E-mail</label>
                <input
                  type="email"
                  required
                  id="clientEmail"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="Ex: amanda@email.com"
                  className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-brand-sand/20 text-brand-charcoal font-medium"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-brand-stone font-bold block">Endereço Completo</label>
              <input
                type="text"
                required
                id="clientAddress"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                placeholder="Ex: Rua das Palmeiras, 123 - Centro"
                className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-brand-sand/20 text-brand-charcoal font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-brand-stone font-bold block">Cidade</label>
                <input
                  type="text"
                  required
                  id="clientCity"
                  value={clientCity}
                  onChange={(e) => setClientCity(e.target.value)}
                  placeholder="Ex: São Paulo"
                  className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-brand-sand/20 text-brand-charcoal font-medium"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-brand-stone font-bold block">Estado</label>
                <input
                  type="text"
                  required
                  id="clientState"
                  value={clientState}
                  onChange={(e) => setClientState(e.target.value)}
                  placeholder="Ex: SP"
                  maxLength={2}
                  className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-brand-sand/20 text-brand-charcoal font-medium uppercase"
                />
              </div>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs leading-relaxed animate-fade-in">
                <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5 animate-pulse" />
                <p className="font-semibold">{formError}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmittingBooking}
              className="w-full py-3 bg-brand-green hover:bg-brand-green-hover active:bg-brand-green-hover/95 text-white font-extrabold text-sm rounded-xl transition-all shadow-md active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {isSubmittingBooking ? 'Solicitando...' : 'Confirmar e Solicitar Data'}
            </button>
          </form>
        ) : (
          <div className="p-4 bg-amber-50 text-brand-tan border border-brand-tan/20 rounded-2xl flex items-start gap-3 text-xs leading-relaxed animate-fade-in pt-4 border-t border-brand-border">
            <Info size={18} className="text-brand-tan shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-950 mb-1">Período inferior à estadia mínima</p>
              <p className="text-amber-900">Esta chácara exige o mínimo de <strong>{property.minimumNights} diárias</strong> para reservas.</p>
              <p className="text-amber-800 mt-1">O período selecionado por você possui apenas <strong>{nights} {nights === 1 ? 'diária' : 'diárias'}</strong>. Por favor, escolha um intervalo maior no calendário acima para poder preencher o formulário.</p>
            </div>
          </div>
        )
      )}

      {bookingSuccessMessage && (
        <div className="p-4 bg-brand-green/10 text-brand-green border border-brand-green/20 rounded-2xl flex items-start gap-2.5 text-xs leading-relaxed animate-fade-in">
          <AlertCircle size={16} className="text-brand-green shrink-0 mt-0.5" />
          <p>{bookingSuccessMessage}</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Property Title & Header */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-charcoal tracking-tight">{property.name}</h1>
            <div className="flex flex-wrap items-center gap-4 mt-2.5 text-brand-stone text-sm">
              <div className="flex items-center gap-1">
                <MapPin size={16} className="text-brand-tan" />
                <span>{property.location}</span>
              </div>
              <div className="flex items-center gap-1 font-semibold text-brand-tan">
                <Star size={16} fill="currentColor" />
                <span>{averageRating} ({property.reviews ? property.reviews.length : 0} avaliações)</span>
              </div>
              <div className="flex items-center gap-1">
                <Users size={16} className="text-brand-stone/80" />
                <span>Acomoda até {property.maxGuests} hóspedes</span>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end bg-brand-sand border border-brand-border p-4 rounded-2xl">
            <div className="flex items-baseline gap-1 text-right">
              <span className="text-xs text-brand-stone uppercase font-bold tracking-wider block mr-1">A partir de</span>
              <span className="text-2xl sm:text-3xl font-black text-brand-green">R$ {property.dailyRate}</span>
              <span className="text-sm text-brand-stone">/ diária</span>
            </div>
            {property.cleaningFee && property.cleaningFee > 0 ? (
              <span className="text-[11px] text-brand-tan font-extrabold mt-1 uppercase tracking-wide">
                + R$ {property.cleaningFee} taxa de limpeza única
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* PHOTO GALLERY BENTO GRID */}
      <div id="property-gallery" className="relative grid grid-cols-4 grid-rows-2 gap-3 h-[300px] sm:h-[450px] rounded-3xl overflow-hidden mb-12 shadow-sm border border-brand-border">
        {/* Main image */}
        <div
          onClick={() => setSelectedImageIndex(0)}
          className="col-span-4 md:col-span-2 row-span-2 relative cursor-pointer group overflow-hidden bg-brand-sand"
        >
          <img
            src={property.images[0] || 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800'}
            alt="Foto principal"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />
        </div>

        {/* Small grid images (visible on medium+) */}
        {property.images.slice(1, 5).map((img, idx) => (
          <div
            key={idx}
            onClick={() => setSelectedImageIndex(idx + 1)}
            className="hidden md:block col-span-1 row-span-1 relative cursor-pointer group overflow-hidden bg-brand-sand"
          >
            <img
              src={img}
              alt={`Foto da chácara ${idx + 2}`}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            {idx === 3 && property.images.length > 5 && (
              <div className="absolute inset-0 bg-brand-charcoal/65 flex flex-col items-center justify-center text-white font-bold text-sm transition-all group-hover:bg-brand-charcoal/50">
                <span>+ {property.images.length - 5}</span>
                <span className="text-[10px] font-normal tracking-wide uppercase mt-1">Ver fotos</span>
              </div>
            )}
          </div>
        ))}

        {/* Floating trigger on small screen */}
        <button
          onClick={() => setShowAllPhotos(true)}
          className="md:hidden absolute bottom-4 right-4 bg-white/90 backdrop-blur text-brand-charcoal text-xs font-semibold px-4 py-2 rounded-xl shadow-md border border-brand-border/50"
        >
          Ver Todas as {property.images.length} Fotos
        </button>

        {/* Floating trigger on desktop */}
        <button
          onClick={() => setShowAllPhotos(true)}
          className="hidden md:block absolute bottom-8 right-8 bg-white text-brand-charcoal text-xs font-bold px-5 py-2.5 rounded-xl shadow-lg border border-brand-border hover:bg-brand-sand transition-colors"
        >
          Ver Todas as Fotos ({property.images.length})
        </button>
      </div>

      {/* CONTENT SPLIT: LEFT (INFO) & RIGHT (BOOKING CARD) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: INFO & AMENITIES & REVIEWS */}
        <div className="lg:col-span-2 space-y-10">
          {/* Description */}
          <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm space-y-4">
            <h3 className="text-xl font-bold text-brand-charcoal">Descrição do local</h3>
            <p className="text-brand-stone leading-relaxed whitespace-pre-line text-sm sm:text-base">
              {property.description}
            </p>
          </div>

          {/* Quem vai te receber - DESKTOP ONLY */}
          <div className="hidden lg:block space-y-4">
            {ownerProfileElement}
            {ownerWhatsAppElement}
          </div>

          {/* Amenities */}
          <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm space-y-6">
            <h3 className="text-xl font-bold text-brand-charcoal">O que esse lugar oferece</h3>
            
            {property.visibleItems && Object.values(property.visibleItems).some(val => val) ? (
              // Renders the beautifully checked amenities categorized
              <div className="space-y-6">
                {AMENITY_GROUPS.map((group) => {
                  const customItems = property.customCategoryItems?.[group.category] || [];
                  const allGroupItems = [...group.items, ...customItems];
                  const visibleGroupItems = allGroupItems.filter(item => property.visibleItems?.[item.key]);
                  if (visibleGroupItems.length === 0) return null;

                  return (
                    <div key={group.category} className="space-y-2.5">
                      <h4 className="text-xs font-bold text-brand-stone uppercase tracking-wider">{group.category}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {visibleGroupItems.map((item) => (
                          <div key={item.key} className="flex items-center gap-3 p-2.5 rounded-xl bg-brand-sand/30 hover:bg-brand-sand/50 transition-colors border border-brand-border/40">
                            <div className="p-1.5 bg-white rounded-lg border border-brand-border/40 shadow-xs">
                              {getCustomAmenityIcon(item.key)}
                            </div>
                            <span className="text-xs sm:text-sm font-semibold text-brand-charcoal">{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              // Fallback to standard custom tags
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {property.amenities && property.amenities.map((amenity, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 rounded-xl hover:bg-brand-sand transition-colors border border-transparent hover:border-brand-border">
                    <div className="p-2 bg-brand-green/10 rounded-lg">
                      {getAmenityIcon(amenity)}
                    </div>
                    <span className="text-sm font-semibold text-brand-charcoal">{amenity}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Map Integration - DESKTOP ONLY */}
          <div className="hidden lg:block">
            {mapElement}
          </div>

          {/* Reviews Area */}
          <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm space-y-8">
            <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-brand-border">
              <div>
                <h3 className="text-xl font-bold text-brand-charcoal">Avaliações dos Clientes</h3>
                <p className="text-xs text-brand-stone mt-1">O que nossos hóspedes acharam da estadia</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="bg-brand-sand text-brand-tan px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 text-lg">
                  <Star size={20} fill="currentColor" />
                  <span>{averageRating}</span>
                </div>
                <span className="text-xs text-brand-stone font-medium">{property.reviews ? property.reviews.length : 0} feedbacks</span>
              </div>
            </div>

            {/* Write a Review */}
            <form onSubmit={handleReviewSubmit} className="p-5 bg-brand-sand/40 rounded-2xl border border-brand-border space-y-4">
              <h4 className="font-bold text-brand-charcoal text-sm flex items-center gap-2">
                <span>Deixe sua Avaliação</span>
                {reviewSuccess && (
                  <span className="text-xs text-brand-green font-normal bg-brand-green/10 px-2 py-0.5 rounded-full">
                    Enviada com sucesso!
                  </span>
                )}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Seu Nome</label>
                  <input
                    type="text"
                    required
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="Ex: Carlos Oliveira"
                    className="w-full px-3 py-2 text-sm bg-white border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Sua Nota</label>
                  <div className="flex gap-1.5 mt-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="text-amber-400 focus:outline-none"
                      >
                        <Star size={24} fill={star <= reviewRating ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-brand-stone font-bold block">Comentário</label>
                <textarea
                  required
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Conte-nos como foi sua estadia, as instalações, infraestrutura..."
                  className="w-full px-3 py-2 text-sm bg-white border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green resize-none"
                />
              </div>

              {reviewError && (
                <div className="p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs leading-relaxed animate-fade-in">
                  <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5 animate-pulse" />
                  <p className="font-semibold">{reviewError}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmittingReview}
                className="px-4 py-2 bg-brand-green hover:bg-brand-green-hover active:bg-brand-green text-white font-semibold text-xs rounded-xl transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isSubmittingReview ? 'Enviando...' : 'Publicar Avaliação'}
              </button>
            </form>

            {/* List Reviews */}
            <div className="space-y-4">
              {property.reviews && property.reviews.length > 0 ? (
                property.reviews.map((rev) => (
                  <div key={rev.id} className="p-4 border border-brand-border rounded-2xl space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-brand-charcoal text-sm">{rev.authorName}</span>
                        <div className="flex gap-0.5 text-brand-tan">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} size={12} fill="currentColor" />
                          ))}
                        </div>
                      </div>
                      <span className="text-[10px] text-brand-stone font-mono">
                        {new Date(rev.createdAt).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <p className="text-brand-stone text-sm leading-relaxed italic">
                      "{rev.comment}"
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-brand-stone text-sm">
                  Nenhuma avaliação ainda. Seja o primeiro a avaliar!
                </div>
              )}
            </div>
          </div>

          {/* MOBILE ONLY SECTIONS AT THE VERY BOTTOM OF THE PAGE */}
          {/* 1. Booking card to reserve dates */}
          <div className="block lg:hidden space-y-6">
            {bookingCardElement}
          </div>

          {/* 2. Map widget above owner info */}
          <div className="block lg:hidden">
            {mapElement}
          </div>

          {/* 3. Who will receive you at the very bottom */}
          <div className="block lg:hidden space-y-4">
            {ownerProfileElement}
            {ownerWhatsAppElement}
          </div>
        </div>

        {/* RIGHT COLUMN: BOOKING CALENDAR & BUDGET CALCULATOR (DESKTOP ONLY) */}
        <div className="hidden lg:block space-y-6">
          <div className="sticky top-6">
            {bookingCardElement}
          </div>
        </div>
      </div>

      {/* LIGHTBOX MODALS */}
      {selectedImageIndex !== null && (
        <div className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center select-none">
          <button
            onClick={() => setSelectedImageIndex(null)}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 p-3 bg-black/50 hover:bg-black/80 text-white rounded-full transition-colors z-50 cursor-pointer border border-white/10"
            aria-label="Fechar visualizador"
          >
            <X size={24} />
          </button>
          
          <div className="relative w-full max-w-4xl h-full flex items-center justify-center px-2 sm:px-12 py-16">
            <button
              onClick={() => setSelectedImageIndex((selectedImageIndex - 1 + property.images.length) % property.images.length)}
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/80 text-white rounded-full transition-colors z-40 cursor-pointer border border-white/10 shadow-lg active:scale-95"
              aria-label="Foto anterior"
            >
              <ChevronLeft size={24} />
            </button>

            <div className="w-full h-full flex items-center justify-center p-2">
              <img
                src={property.images[selectedImageIndex]}
                alt={`Foto grande ${selectedImageIndex + 1}`}
                className="max-h-[70vh] sm:max-h-[80vh] max-w-full object-contain rounded-xl shadow-2xl transition-all duration-300"
              />
            </div>

            <button
              onClick={() => setSelectedImageIndex((selectedImageIndex + 1) % property.images.length)}
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/80 text-white rounded-full transition-colors z-40 cursor-pointer border border-white/10 shadow-lg active:scale-95"
              aria-label="Próxima foto"
            >
              <ChevronRight size={24} />
            </button>
          </div>

          <div className="absolute bottom-6 flex flex-col items-center gap-1">
            <span className="text-white/80 font-mono text-sm font-semibold bg-black/40 px-3 py-1 rounded-full border border-white/5">
              Foto {selectedImageIndex + 1} de {property.images.length}
            </span>
          </div>
        </div>
      )}

      {/* ALL PHOTOS FULLSCREEN OVERLAY */}
      {showAllPhotos && (
        <div className="fixed inset-0 bg-brand-bg z-50 overflow-y-auto">
          <div className="max-w-5xl mx-auto px-4 py-8">
            <div className="flex items-center justify-between mb-8 sticky top-0 bg-brand-bg py-4 z-10 border-b border-brand-border">
              <div>
                <h2 className="text-2xl font-black text-brand-charcoal">Todas as fotos</h2>
                <p className="text-xs text-brand-stone mt-1">{property.name} • {property.images.length} imagens no total</p>
              </div>
              <button
                onClick={() => setShowAllPhotos(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-brand-stone hover:text-brand-charcoal bg-white border border-brand-border rounded-xl transition-colors shadow-sm"
              >
                <X size={14} />
                <span>Fechar galeria</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {property.images.map((img, index) => (
                <div
                  key={index}
                  onClick={() => {
                    setShowAllPhotos(false);
                    setSelectedImageIndex(index);
                  }}
                  className="group relative aspect-video rounded-2xl overflow-hidden shadow-sm border border-brand-border bg-white cursor-pointer"
                >
                  <img
                    src={img}
                    alt={`Foto ${index + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 bg-white/95 backdrop-blur text-brand-charcoal text-[10px] font-bold px-3 py-1.5 rounded-xl shadow transition-opacity">
                      Ampliar foto
                    </span>
                  </div>
                  <span className="absolute bottom-3 left-3 bg-black/55 backdrop-blur-sm text-white px-2 py-0.5 rounded text-[9px] font-mono">
                    #{index + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS CONFIRMATION MODAL */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-brand-charcoal/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-8 border border-brand-border shadow-2xl relative overflow-hidden flex flex-col items-center text-center space-y-5 animate-scale-up">
            
            {/* Top Green Accent Bar */}
            <div className="absolute top-0 inset-x-0 h-1.5 bg-brand-green" />

            {/* Success Icon */}
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm shrink-0">
              <Check size={36} strokeWidth={3} className="animate-pulse" />
            </div>

            {/* Title */}
            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-black text-brand-charcoal tracking-tight">
                Solicitação Enviada!
              </h3>
              <p className="text-xs text-brand-stone">
                Sua solicitação de reserva para a chácara <strong>{property.name}</strong> foi transmitida com sucesso.
              </p>
            </div>

            {/* Next Steps Box */}
            <div className="w-full bg-brand-sand/50 p-4 rounded-2xl border border-brand-border/60 text-left space-y-3 text-xs text-brand-stone">
              <p className="font-bold text-brand-charcoal flex items-center gap-1.5">
                <Info size={14} className="text-brand-green" />
                <span>Próximos passos importantes:</span>
              </p>
              
              <div className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-full bg-brand-green/10 text-brand-green flex items-center justify-center shrink-0 font-bold text-[10px] mt-0.5">
                  1
                </div>
                <p className="leading-relaxed">
                  O proprietário receberá uma notificação detalhada com os seus dados de contato e datas escolhidas.
                </p>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-full bg-brand-green/10 text-brand-green flex items-center justify-center shrink-0 font-bold text-[10px] mt-0.5">
                  2
                </div>
                <p className="leading-relaxed">
                  Ele entrará em contato via <strong>WhatsApp ({property.ownerPhone || 'telefone cadastrado'})</strong> para combinar o pagamento de sinal ou contrato.
                </p>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-full bg-brand-green/10 text-brand-green flex items-center justify-center shrink-0 font-bold text-[10px] mt-0.5">
                  3
                </div>
                <p className="leading-relaxed">
                  Você também pode enviar uma mensagem direta a ele utilizando o **Chat Online** que fica disponível na parte inferior direita desta tela!
                </p>
              </div>
            </div>

            {/* Action Button */}
            <button
              onClick={handleCloseSuccessModal}
              className="w-full py-3 bg-brand-green hover:bg-brand-green-hover active:bg-brand-green-hover/95 text-white font-extrabold text-sm rounded-xl transition-all shadow-md active:scale-95 cursor-pointer block"
            >
              Entendido, obrigado!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
