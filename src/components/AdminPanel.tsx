import React, { useState, useEffect } from 'react';
import {
  Home, Plus, Settings, Calendar, ClipboardList, Star, MessageSquare, Link,
  Copy, Save, Trash2, Check, X, AlertCircle, RefreshCw, DollarSign, MapPin, Users, Info, Lock,
  List, ChevronLeft, ChevronRight, Eye, EyeOff, Upload, User, LogOut, QrCode, Download
} from 'lucide-react';
import QRCode from 'qrcode';
import { Property, Booking, Review, ChatMessage, AMENITY_GROUPS } from '../types';
import { api } from '../lib/api';

interface AdminPanelProps {
  properties: Property[];
  onRefreshData: () => void;
  selectedPropertyId: string | null;
  onSelectProperty: (id: string) => void;
  globalTitle: string;
  onRefreshSettings: () => void;
  settings: any;
}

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

// Helper to resize and optimize images to 1080x1080 JPEG
const resizeAndOptimizeImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string); // Fallback
          return;
        }

        // Fill background with white
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, 1080, 1080);

        // Calculate "cover" positioning
        const imgRatio = img.width / img.height;
        let drawWidth = 1080;
        let drawHeight = 1080;
        let offsetX = 0;
        let offsetY = 0;

        if (imgRatio > 1) {
          // Landscape
          drawWidth = 1080 * imgRatio;
          offsetX = (1080 - drawWidth) / 2;
        } else {
          // Portrait
          drawHeight = 1080 / imgRatio;
          offsetY = (1080 - drawHeight) / 2;
        }

        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

        // Convert to high-quality JPEG base64 (compressing to reduce memory and storage space)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Erro ao carregar imagem para redimensionamento.'));
      img.src = event.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Erro ao ler arquivo.'));
    reader.readAsDataURL(file);
  });
};

export default function AdminPanel({
  properties,
  onRefreshData,
  selectedPropertyId,
  onSelectProperty,
  globalTitle,
  onRefreshSettings,
  settings
 }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'calendar' | 'bookings' | 'reviews' | 'settings' | 'finance'>('info');

  // Selected Property
  const currentProperty = properties.find((p) => p.id === selectedPropertyId) || properties[0];

  // Forms states (initialized to currentProperty values via useEffect)
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editLoc, setEditLoc] = useState('');
  const [editLat, setEditLat] = useState(-23.5505);
  const [editLng, setEditLng] = useState(-46.6333);
  const [editRate, setEditRate] = useState(0);
  const [editWeekendRate, setEditWeekendRate] = useState(0);
  const [editHolidayRate, setEditHolidayRate] = useState(0);
  const [editCleaningFee, setEditCleaningFee] = useState(0);
  const [editMaxGuests, setEditMaxGuests] = useState(10);
  const [editAmenities, setEditAmenities] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [newImageInput, setNewImageInput] = useState('');
  const [editCheckInInstructions, setEditCheckInInstructions] = useState('');
  const [editHouseRules, setEditHouseRules] = useState('');
  const [editBrandName, setEditBrandName] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editOwnerPhoto, setEditOwnerPhoto] = useState('');
  const [editOwnerBio, setEditOwnerBio] = useState('');
  const [editOwnerPhone, setEditOwnerPhone] = useState('');
  const [editVisibleItems, setEditVisibleItems] = useState<Record<string, boolean>>({});
  const [editCustomCategoryItems, setEditCustomCategoryItems] = useState<Record<string, { key: string; label: string }[]>>({});
  const [newAmenityInputs, setNewAmenityInputs] = useState<Record<string, string>>({});
  const [activeInputCategory, setActiveInputCategory] = useState<string | null>(null);

  // Add Custom Rate State
  const [customRateDate, setCustomRateDate] = useState('');
  const [customRateVal, setCustomRateVal] = useState(0);

  // Add Expense State
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseVal, setExpenseVal] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [expenseCat, setExpenseCat] = useState('Limpeza');

  // Block Date State
  const [blockDateVal, setBlockDateVal] = useState('');

  // Add Property State
  const [isAddingProperty, setIsAddingProperty] = useState(false);
  const [newPropName, setNewPropName] = useState('');
  const [newPropDesc, setNewPropDesc] = useState('');
  const [newPropLoc, setNewPropLoc] = useState('');
  const [newPropRate, setNewPropRate] = useState(800);
  const [newPropWeekendRate, setNewPropWeekendRate] = useState(1200);
  const [newPropHolidayRate, setNewPropHolidayRate] = useState(1500);
  const [newPropMaxGuests, setNewPropMaxGuests] = useState(12);
  const [newPropMinNights, setNewPropMinNights] = useState(1);
  const [newPropCheckInInstructions, setNewPropCheckInInstructions] = useState('');
  const [newPropHouseRules, setNewPropHouseRules] = useState('');
  const [newPropBrandName, setNewPropBrandName] = useState('');

  // Global Commercial Brand Name state for Multi-properties
  const [tempGlobalTitle, setTempGlobalTitle] = useState(globalTitle);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Settings tab customization states
  const [tempHeroBackground, setTempHeroBackground] = useState('');
  const [tempHeroBadge, setTempHeroBadge] = useState('');
  const [tempHeroTitle, setTempHeroTitle] = useState('');
  const [tempHeroDescription, setTempHeroDescription] = useState('');
  const [tempAdminPassword, setTempAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isUploadingBackground, setIsUploadingBackground] = useState(false);

  useEffect(() => {
    if (settings) {
      setTempGlobalTitle(settings.globalTitle || globalTitle);
      setTempHeroBackground(settings.heroBackground || 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1600');
      setTempHeroBadge(settings.heroBadge || 'Reservas de Temporada e Fins de Semana');
      setTempHeroTitle(settings.heroTitle || 'Encontre o Refúgio Perfeito para o seu Descanso');
      setTempHeroDescription(settings.heroDescription || 'Chácaras exclusivas com infraestrutura completa, piscinas aquecidas, áreas gourmets de alto padrão, salão de jogos e total privacidade. Reserve direto com o proprietário.');
      setTempAdminPassword(settings.adminPassword || 'admin123');
    }
  }, [settings, globalTitle]);

  const handleSaveAllSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      await api.saveSettings({
        globalTitle: tempGlobalTitle,
        heroBackground: tempHeroBackground,
        heroBadge: tempHeroBadge,
        heroTitle: tempHeroTitle,
        heroDescription: tempHeroDescription,
        adminPassword: tempAdminPassword
      });
      setShowSaveSuccess(true);
      setTimeout(() => setShowSaveSuccess(false), 4000);
      onRefreshSettings();
    } catch (err) {
      console.error(err);
      alert('Falha ao salvar as configurações.');
    }
  };

  const handleHeroBackgroundUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingBackground(true);
      const base64 = await resizeAndOptimizeImage(file);
      
      const dotIndex = file.name.lastIndexOf('.');
      const originalNameWithoutExt = dotIndex !== -1 ? file.name.substring(0, dotIndex) : file.name;
      const targetFilename = `hero-${originalNameWithoutExt}.jpg`;

      const data = await api.uploadImage(targetFilename, base64);
      setTempHeroBackground(base64);
    } catch (err) {
      console.error('Upload background error:', err);
      alert('Falha ao processar arquivo.');
    } finally {
      setIsUploadingBackground(false);
    }
  };

  const handleSaveGlobalTitle = async () => {
    try {
      await api.saveSettings({ ...settings, globalTitle: tempGlobalTitle });
      setShowSaveSuccess(true);
      setTimeout(() => setShowSaveSuccess(false), 4000);
      onRefreshSettings();
    } catch (err) {
      console.error(err);
      alert('Falha ao salvar o nome comercial do topo.');
    }
  };

  // Minimum nights edit state
  const [editMinNights, setEditMinNights] = useState(1);

  // Safe delete confirmation state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Safe activation/inactivation confirmation state
  const [showActiveToggleConfirm, setShowActiveToggleConfirm] = useState(false);

  // Custom toast notification state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Custom alert shadow function to prevent browser popup block in sandboxed iframes
  const alert = (message: string) => {
    const isError = /erro|falha|mínimo|obrigatório/i.test(message);
    const isSuccess = /sucesso|cadastrada|salva|atualizada|excluída/i.test(message);
    showToast(message, isError ? 'error' : isSuccess ? 'success' : 'info');
  };

  // Lockscreen authentication state
  const [isLocked, setIsLocked] = useState(() => !sessionStorage.getItem('admin_authenticated'));
  const [passcode, setPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState(false);

  // Image Uploading state
  const [isUploading, setIsUploading] = useState(false);

  // Chat message State
  const [ownerReply, setOwnerReply] = useState('');

  // Inline deletion confirmation state for expenses
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);

  // Inline deletion confirmation state for reviews
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  // Clipboard copy state
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // QR Code generator states
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [showQrModal, setShowQrModal] = useState(false);

  // Generate QR Code whenever currentProperty ID changes
  useEffect(() => {
    if (currentProperty?.id) {
      const link = `${window.location.origin}/#/imovel/${currentProperty.id}`;
      QRCode.toDataURL(link, {
        width: 512,
        margin: 2,
        color: {
          dark: '#112e1f', // use matching brand green
          light: '#ffffff'
        }
      })
      .then(url => setQrCodeUrl(url))
      .catch(err => console.error('Error generating QR Code:', err));
    }
  }, [currentProperty?.id]);

  // Bookings View States
  const [bookingViewMode, setBookingViewMode] = useState<'list' | 'calendar'>('list');
  const [bookingCalendarDate, setBookingCalendarDate] = useState(new Date());
  const [selectedBookingDetail, setSelectedBookingDetail] = useState<Booking | null>(null);
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);

  // Load Form Data when active property changes
  useEffect(() => {
    if (currentProperty) {
      setEditName(currentProperty.name);
      setEditDesc(currentProperty.description);
      setEditLoc(currentProperty.location);
      setEditLat(currentProperty.mapCoordinates.lat);
      setEditLng(currentProperty.mapCoordinates.lng);
      setEditRate(currentProperty.dailyRate);
      setEditWeekendRate(currentProperty.weekendRate !== undefined ? currentProperty.weekendRate : currentProperty.dailyRate);
      setEditHolidayRate(currentProperty.holidayRate !== undefined ? currentProperty.holidayRate : currentProperty.dailyRate);
      setEditCleaningFee(currentProperty.cleaningFee !== undefined ? currentProperty.cleaningFee : 0);
      setEditMaxGuests(currentProperty.maxGuests);
      setEditAmenities((currentProperty.amenities || []).join(', '));
      setEditImages(currentProperty.images || []);
      setEditMinNights(currentProperty.minimumNights !== undefined ? currentProperty.minimumNights : 1);
      setEditCheckInInstructions(currentProperty.checkInInstructions || '');
      setEditHouseRules(currentProperty.houseRules || '');
      setEditBrandName(currentProperty.brandName || '');
      setEditOwnerName(currentProperty.ownerName || '');
      setEditOwnerPhoto(currentProperty.ownerPhoto || '');
      setEditOwnerBio(currentProperty.ownerBio || '');
      setEditOwnerPhone(currentProperty.ownerPhone || '');
      setEditVisibleItems(currentProperty.visibleItems || {});
      setEditCustomCategoryItems(currentProperty.customCategoryItems || {});
      setShowDeleteConfirm(false);
    }
  }, [currentProperty]);

  // Safe Lock screen Unlock
  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPassword = settings?.adminPassword || 'admin123';
    if (passcode === correctPassword) {
      sessionStorage.setItem('admin_authenticated', 'true');
      setIsLocked(false);
      setPasscodeError(false);
    } else {
      setPasscodeError(true);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('admin_authenticated');
    setIsLocked(true);
    setPasscode('');
  };

  // Lock screen Gate
  if (isLocked) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-[2.5rem] border border-brand-border shadow-xl space-y-6 text-center animate-fade-in">
        <div className="w-14 h-14 bg-brand-sand rounded-2xl flex items-center justify-center text-brand-green mx-auto shadow-sm">
          <Lock size={26} />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-brand-charcoal">Acesso Restrito ao Proprietário</h2>
          <p className="text-xs text-brand-stone leading-relaxed">
            Este painel contém dados confidenciais de faturamento, reservas e contatos dos clientes. Por favor, digite a senha de acesso para continuar.
          </p>
        </div>
        <form onSubmit={handleUnlock} className="space-y-4">
          <div className="space-y-1">
            <input
              type="password"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                setPasscodeError(false);
              }}
              placeholder="Digite a senha de acesso (padrão: admin123)"
              className={`w-full px-4 py-3 text-center font-bold text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 ${passcodeError ? 'border-rose-500 focus:border-rose-500 bg-rose-50/30 text-rose-800' : 'border-brand-border focus:border-brand-green bg-white text-brand-charcoal'}`}
            />
            {passcodeError && (
              <p className="text-[10px] text-rose-600 font-bold animate-pulse mt-1">Senha incorreta. Tente novamente.</p>
            )}
          </div>
          <button
            type="submit"
            className="w-full py-3 bg-brand-green hover:bg-brand-green-hover text-white font-extrabold text-sm rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
          >
            Entrar no Painel
          </button>
        </form>
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <AlertCircle className="mx-auto text-brand-tan" size={48} />
        <h2 className="text-xl font-bold text-brand-charcoal">Nenhum imóvel disponível</h2>
        <p className="text-sm text-brand-stone">Adicione seu primeiro imóvel para acessar o painel de controle.</p>
        <button
          onClick={() => setIsAddingProperty(true)}
          className="px-5 py-2.5 bg-brand-green text-white rounded-xl text-sm font-bold shadow hover:bg-brand-green-hover transition-colors"
        >
          Cadastrar Primeira Chácara
        </button>

        {isAddingProperty && (
          <div className="fixed inset-0 bg-brand-charcoal/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 text-left">
            <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-lg w-full border border-brand-border animate-scale-up space-y-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-brand-border pb-4">
                <h3 className="text-xl font-bold text-brand-charcoal">Cadastrar Nova Chácara</h3>
                <button
                  onClick={() => setIsAddingProperty(false)}
                  className="p-1 hover:bg-brand-sand border border-brand-border rounded-lg text-brand-stone hover:text-brand-charcoal"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateProperty} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Nome da Chácara</label>
                  <input
                    type="text"
                    required
                    value={newPropName}
                    onChange={(e) => setNewPropName(e.target.value)}
                    placeholder="Ex: Recanto dos Pinheiros"
                    className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Descrição</label>
                  <textarea
                    rows={3}
                    value={newPropDesc}
                    onChange={(e) => setNewPropDesc(e.target.value)}
                    placeholder="Conte sobre o imóvel, áreas de lazer, quartos..."
                    className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Endereço Completo</label>
                  <input
                    type="text"
                    required
                    value={newPropLoc}
                    onChange={(e) => setNewPropLoc(e.target.value)}
                    placeholder="Ex: Av. Principal, Km 4 - Indaiatuba, SP"
                    className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-brand-stone font-bold block">Diária (R$)</label>
                    <input
                      type="number"
                      required
                      value={newPropRate}
                      onChange={(e) => setNewPropRate(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-brand-stone font-bold block">Máx Hóspedes</label>
                    <input
                      type="number"
                      required
                      value={newPropMaxGuests}
                      onChange={(e) => setNewPropMaxGuests(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-brand-stone font-bold block">Mín Diárias</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={newPropMinNights}
                      onChange={(e) => setNewPropMinNights(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-brand-stone font-bold block">Diária Fim de Semana (Sex-Dom) (R$)</label>
                    <input
                      type="number"
                      required
                      value={newPropWeekendRate}
                      onChange={(e) => setNewPropWeekendRate(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-brand-stone font-bold block">Diária Feriados (R$)</label>
                    <input
                      type="number"
                      required
                      value={newPropHolidayRate}
                      onChange={(e) => setNewPropHolidayRate(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Nome de Marca / Empresa (Opcional)</label>
                  <input
                    type="text"
                    value={newPropBrandName}
                    onChange={(e) => setNewPropBrandName(e.target.value)}
                    placeholder="Ex: Recanto dos Pinheiros Premium (deixe em branco para usar o nome da chácara)"
                    className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Instruções de Check-In (WhatsApp)</label>
                  <textarea
                    rows={2}
                    value={newPropCheckInInstructions}
                    onChange={(e) => setNewPropCheckInInstructions(e.target.value)}
                    placeholder="Instruções enviadas por WhatsApp (horário de chegada, entrega das chaves, etc...)"
                    className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Regras da Casa (WhatsApp)</label>
                  <textarea
                    rows={2}
                    value={newPropHouseRules}
                    onChange={(e) => setNewPropHouseRules(e.target.value)}
                    placeholder="Regras enviadas por WhatsApp (horário de silêncio, lixo, pets, etc...)"
                    className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none"
                  />
                </div>

                <div className="p-4 bg-brand-sand rounded-2xl flex items-start gap-2.5 text-xs text-brand-stone leading-normal">
                  <Info size={16} className="text-brand-green shrink-0 mt-0.5" />
                  <p>O imóvel será criado inicialmente com uma galeria de fotos de alta qualidade e comodidades padrão. Você poderá editá-las a qualquer momento de dentro do painel!</p>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-brand-green hover:bg-brand-green-hover text-white font-extrabold text-sm rounded-xl transition-all shadow-md active:scale-95 cursor-pointer text-center"
                >
                  Cadastrar Chácara
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Copy Link helper
  const copyClientLink = (slug: string) => {
    const link = `${window.location.origin}/#/imovel/${slug}`;
    navigator.clipboard.writeText(link);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  // Save General Property Info Changes
  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProperty || isSaving) return;

    setIsSaving(true);
    const updatedProp: Property = {
      ...currentProperty,
      name: editName,
      description: editDesc,
      location: editLoc,
      mapCoordinates: { lat: Number(editLat), lng: Number(editLng) },
      dailyRate: Number(editRate),
      weekendRate: Number(editWeekendRate),
      holidayRate: Number(editHolidayRate),
      cleaningFee: Number(editCleaningFee),
      maxGuests: Number(editMaxGuests),
      amenities: editAmenities.split(',').map((s) => s.trim()).filter(Boolean),
      images: editImages,
      minimumNights: Number(editMinNights),
      checkInInstructions: editCheckInInstructions,
      houseRules: editHouseRules,
      brandName: editBrandName,
      ownerName: editOwnerName,
      ownerPhoto: editOwnerPhoto,
      ownerBio: editOwnerBio,
      ownerPhone: editOwnerPhone,
      visibleItems: editVisibleItems,
      customCategoryItems: editCustomCategoryItems,
    };

    try {
      await api.saveProperty(updatedProp);
      setShowSaveSuccess(true);
      setTimeout(() => setShowSaveSuccess(false), 4000);
      onRefreshData();
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar as alterações.');
    } finally {
      setIsSaving(false);
    }
  };

  // Add Property (Create new chácara)
  async function handleCreateProperty(e: React.FormEvent) {
    e.preventDefault();
    if (!newPropName || !newPropLoc) {
      alert('Nome e localização são obrigatórios.');
      return;
    }

    const slug = newPropName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // remove accents
      .replace(/[^a-z0-9]+/g, '-') // replace non-alphanumeric with hyphen
      .replace(/(^-|-$)/g, ''); // remove leading/trailing hyphens

    // Use default premium Unsplash image portfolio for the new property
    const defaultImages = [
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800',
      'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=800',
      'https://images.unsplash.com/photo-1558904541-efa8c1a68fc6?w=800',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800',
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800',
      'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800'
    ];

    const newPropertyPayload: Property = {
      id: slug,
      name: newPropName,
      description: newPropDesc || 'Nova chácara para acomodação.',
      location: newPropLoc,
      mapCoordinates: { lat: -23.5505 + (Math.random() - 0.5) * 0.1, lng: -46.6333 + (Math.random() - 0.5) * 0.1 },
      dailyRate: Number(newPropRate),
      weekendRate: Number(newPropWeekendRate),
      holidayRate: Number(newPropHolidayRate),
      cleaningFee: 0,
      maxGuests: Number(newPropMaxGuests),
      minimumNights: Number(newPropMinNights),
      amenities: ['Piscina', 'Churrasqueira', 'Área Verde', 'Wi-Fi'],
      images: defaultImages,
      unavailableDates: [],
      customRates: {},
      bookings: [],
      reviews: [],
      chats: [],
      checkInInstructions: newPropCheckInInstructions,
      houseRules: newPropHouseRules,
      brandName: newPropBrandName || newPropName
    };

    try {
      await api.saveProperty(newPropertyPayload);
      setIsAddingProperty(false);
      setNewPropName('');
      setNewPropDesc('');
      setNewPropLoc('');
      setNewPropRate(800);
      setNewPropWeekendRate(1200);
      setNewPropHolidayRate(1500);
      setNewPropMaxGuests(12);
      setNewPropMinNights(1);
      setNewPropCheckInInstructions('');
      setNewPropHouseRules('');
      setNewPropBrandName('');
      
      onRefreshData();
      onSelectProperty(slug);
      alert(`Chácara "${newPropName}" cadastrada com sucesso!`);
    } catch (err) {
      console.error(err);
      alert('Erro ao cadastrar chácara.');
    }
  };

  // File Upload Helper
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadedUrls: string[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        try {
          // Automatically resize and optimize image to 1080x1080 JPEG Base64
          const base64 = await resizeAndOptimizeImage(file);
          
          // Ensure the filename ends with .jpg since we converted it
          const dotIndex = file.name.lastIndexOf('.');
          const originalNameWithoutExt = dotIndex !== -1 ? file.name.substring(0, dotIndex) : file.name;
          const targetFilename = `${originalNameWithoutExt}.jpg`;

          await api.uploadImage(targetFilename, base64);
          uploadedUrls.push(base64);
        } catch (err) {
          console.error('Error uploading file:', file.name, err);
        }
      }

      if (uploadedUrls.length > 0) {
        setEditImages((prev) => [...prev, ...uploadedUrls]);
      }
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  // Host profile picture uploader helper
  const handleHostPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      // Automatically resize and optimize image to 1080x1080 JPEG Base64
      const base64 = await resizeAndOptimizeImage(file);
      
      // Ensure the filename ends with .jpg since we converted it
      const dotIndex = file.name.lastIndexOf('.');
      const originalNameWithoutExt = dotIndex !== -1 ? file.name.substring(0, dotIndex) : file.name;
      const targetFilename = `${originalNameWithoutExt}.jpg`;

      await api.uploadImage(targetFilename, base64);
      setEditOwnerPhoto(base64);
    } catch (err) {
      console.error(err);
      alert('Erro ao processar imagem de perfil.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  // Safe delete confirmation
  const confirmDeleteProperty = async () => {
    try {
      await api.deleteProperty(currentProperty.id);
      setShowDeleteConfirm(false);
      alert('Chácara excluída do sistema com sucesso.');
      onRefreshData();
      // Reset selected property to first remaining
      const remaining = properties.filter((p) => p.id !== currentProperty.id);
      if (remaining.length > 0) {
        onSelectProperty(remaining[0].id);
      }
    } catch (err) {
      console.error(err);
      alert('Falha ao excluir a chácara do banco de dados.');
    }
  };

  // Toggle Property Active Status
  const confirmToggleActiveStatus = async () => {
    if (!currentProperty) return;
    const isCurrentlyActive = currentProperty.isActive !== false;

    const updatedProp: Property = {
      ...currentProperty,
      isActive: !isCurrentlyActive,
    };

    try {
      await api.saveProperty(updatedProp);
      showToast(isCurrentlyActive ? 'Chácara inativada com sucesso!' : 'Chácara ativada com sucesso!');
      setShowActiveToggleConfirm(false);
      onRefreshData();
    } catch (err) {
      console.error(err);
      showToast('Erro ao alterar o status de ativação.', 'error');
    }
  };



  // Delete Current Property placeholder (replaced with custom confirm)
  const handleDeleteProperty = () => {
    setShowDeleteConfirm(true);
  };

  const getWhatsAppTemplateUrl = (booking: Booking) => {
    const phone = booking.clientPhone.replace(/\D/g, '');
    const cleanPhone = phone.startsWith('55') ? phone : `55${phone}`;
    
    const brand = currentProperty.brandName || currentProperty.name || 'EASY BOOKING';
    const startDateFormatted = booking.startDate ? new Date(booking.startDate + 'T00:00:00').toLocaleDateString('pt-BR') : '';
    const endDateFormatted = booking.endDate ? new Date(booking.endDate + 'T00:00:00').toLocaleDateString('pt-BR') : '';
    
    const checkIn = currentProperty.checkInInstructions || 'Nenhuma instrução cadastrada ainda.';
    const rules = currentProperty.houseRules || 'Nenhuma regra cadastrada ainda.';
    const loc = currentProperty.location || '';
    
    const text = `Olá, *${booking.clientName}*! Tudo bem? 

Aqui é o anfitrião do *${brand}*! 🌿🏡

Passando para compartilhar as informações para a sua estadia confirmada de *${startDateFormatted}* a *${endDateFormatted}*:

📍 *Localização:*
${loc}

🔑 *Instruções de Check-In:*
${checkIn}

🏡 *Regras da Casa:*
${rules}

Qualquer dúvida, estamos à inteira disposição. Tenha uma excelente hospedagem! ✨`;

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  // Manage Bookings (Accept/Cancel)
  const handleUpdateBookingStatus = async (bookingId: string, status: 'confirmed' | 'cancelled') => {
    try {
      const result = await api.updateBookingStatus(currentProperty.id, bookingId, status);
      if (result) {
        onRefreshData();
        setSelectedBookingDetail(prev => prev && prev.id === bookingId ? { ...prev, status } : prev);
      } else {
        alert('Falha ao atualizar agendamento.');
      }
    } catch (err) {
      console.error(err);
      alert('Falha ao atualizar agendamento.');
    }
  };

  // Add Blocked Date
  const handleAddBlockDate = async () => {
    if (!blockDateVal) return;
    if (currentProperty.unavailableDates.includes(blockDateVal)) {
      alert('Esta data já está bloqueada!');
      return;
    }

    const updatedBlockList = [...currentProperty.unavailableDates, blockDateVal].sort();

    try {
      await api.updatePropertyDates(currentProperty.id, { unavailableDates: updatedBlockList });
      setBlockDateVal('');
      onRefreshData();
    } catch (err) {
      console.error(err);
    }
  };

  // Remove Blocked Date
  const handleRemoveBlockDate = async (dateStr: string) => {
    const updatedBlockList = currentProperty.unavailableDates.filter((d) => d !== dateStr);

    try {
      await api.updatePropertyDates(currentProperty.id, { unavailableDates: updatedBlockList });
      onRefreshData();
    } catch (err) {
      console.error(err);
    }
  };

  // Add Custom Rate
  const handleAddCustomRate = async () => {
    if (!customRateDate || !customRateVal || customRateVal <= 0) {
      alert('Preencha a data e o valor da diária.');
      return;
    }

    const updatedRates = {
      ...currentProperty.customRates,
      [customRateDate]: Number(customRateVal),
    };

    try {
      await api.updatePropertyDates(currentProperty.id, { customRates: updatedRates });
      setCustomRateDate('');
      setCustomRateVal(0);
      onRefreshData();
    } catch (err) {
      console.error(err);
    }
  };

  // Remove Custom Rate
  const handleRemoveCustomRate = async (dateStr: string) => {
    const updatedRates = { ...currentProperty.customRates };
    delete updatedRates[dateStr];

    try {
      await api.updatePropertyDates(currentProperty.id, { customRates: updatedRates });
      onRefreshData();
    } catch (err) {
      console.error(err);
    }
  };

  // Add Photo URL helper
  const handleAddPhotoUrl = () => {
    if (!newImageInput.trim()) return;
    setEditImages([...editImages, newImageInput.trim()]);
    setNewImageInput('');
  };

  // Remove Photo index
  const handleRemovePhoto = (idx: number) => {
    setEditImages(editImages.filter((_, i) => i !== idx));
  };

  // Add Expense Helper Handlers
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseDesc.trim() || !expenseVal) {
      alert('Por favor, preencha a descrição e o valor da despesa.');
      return;
    }

    const newExpense = {
      id: Math.random().toString(36).substring(2, 9),
      description: expenseDesc.trim(),
      value: Number(expenseVal),
      date: expenseDate,
      category: expenseCat,
    };

    const updatedExpenses = [...(currentProperty.expenses || []), newExpense];
    const updatedProp: Property = {
      ...currentProperty,
      expenses: updatedExpenses,
    };

    try {
      await api.saveProperty(updatedProp);
      setExpenseDesc('');
      setExpenseVal('');
      setExpenseDate(new Date().toISOString().split('T')[0]);
      setExpenseCat('Limpeza');
      onRefreshData();
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao salvar despesa.');
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    const updatedExpenses = (currentProperty.expenses || []).filter(e => e.id !== expenseId);
    const updatedProp: Property = {
      ...currentProperty,
      expenses: updatedExpenses,
    };

    try {
      await api.saveProperty(updatedProp);
      onRefreshData();
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao excluir despesa.');
    }
  };

  // Owner Chat Send Message
  const handleOwnerSendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerReply.trim()) return;

    const replyMsg: ChatMessage = {
      id: 'm-' + Math.random().toString(36).substr(2, 9),
      sender: 'owner',
      message: ownerReply.trim(),
      createdAt: new Date().toISOString(),
      read: true
    };

    try {
      await api.sendChatMessage(currentProperty.id, replyMsg);
      setOwnerReply('');
      onRefreshData();
    } catch (err) {
      console.error(err);
    }
  };

  // --- BOOKINGS CALENDAR LOGIC ---
  const bYear = bookingCalendarDate.getFullYear();
  const bMonth = bookingCalendarDate.getMonth();

  const getBDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getBFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();

  const bDaysInMonth = getBDaysInMonth(bYear, bMonth);
  const bFirstDay = getBFirstDayOfMonth(bYear, bMonth);

  const bMonthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const handlePrevBMonth = () => {
    setBookingCalendarDate(new Date(bYear, bMonth - 1, 1));
  };

  const handleNextBMonth = () => {
    setBookingCalendarDate(new Date(bYear, bMonth + 1, 1));
  };

  const getBookingForDate = (dateStr: string) => {
    if (!currentProperty.bookings) return null;
    return currentProperty.bookings.find(b => {
      if (b.status === 'cancelled') return false;
      return b.startDate <= dateStr && dateStr < b.endDate;
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Top Bar with Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 pb-6 border-b border-brand-border">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="text-brand-charcoal" size={24} />
            <h1 className="text-2xl font-black text-brand-charcoal uppercase tracking-tight">Painel Administrativo</h1>
          </div>
          <p className="text-xs text-brand-stone mt-1">Gerencie chácaras, diárias, bloqueio de datas e reservas</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Home size={16} className="text-brand-stone" />
            <select
              value={currentProperty.id}
              onChange={(e) => onSelectProperty(e.target.value)}
              className="bg-white border border-brand-border rounded-xl px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green shadow-sm"
            >
              {properties.map((p) => {
                const isDuplicatedName = properties.filter((prop) => prop.name === p.name).length > 1;
                return (
                  <option key={p.id} value={p.id}>
                    {p.name} {isDuplicatedName ? `(${p.id})` : ''} {p.isActive === false ? ' (Inativo)' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <button
            onClick={() => setIsAddingProperty(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-brand-green hover:bg-brand-green-hover active:bg-brand-green-hover/95 text-white rounded-xl text-xs font-bold transition-all shadow shadow-brand-green/10 active:scale-95"
          >
            <Plus size={14} />
            <span>Novo Imóvel</span>
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer"
            title="Sair do painel administrativo"
          >
            <LogOut size={14} />
            <span>Sair</span>
          </button>
        </div>
      </div>

      {/* RENDER ADD PROPERTY MODAL */}
      {isAddingProperty && (
        <div className="fixed inset-0 bg-brand-charcoal/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-lg w-full border border-brand-border animate-scale-up space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-brand-border pb-4">
              <h3 className="text-xl font-bold text-brand-charcoal">Cadastrar Nova Chácara</h3>
              <button
                onClick={() => setIsAddingProperty(false)}
                className="p-1 hover:bg-brand-sand border border-brand-border rounded-lg text-brand-stone hover:text-brand-charcoal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateProperty} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-brand-stone font-bold block">Nome da Chácara</label>
                <input
                  type="text"
                  required
                  value={newPropName}
                  onChange={(e) => setNewPropName(e.target.value)}
                  placeholder="Ex: Recanto dos Pinheiros"
                  className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-brand-stone font-bold block">Descrição</label>
                <textarea
                  rows={3}
                  value={newPropDesc}
                  onChange={(e) => setNewPropDesc(e.target.value)}
                  placeholder="Conte sobre o imóvel, áreas de lazer, quartos..."
                  className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-brand-stone font-bold block">Endereço Completo</label>
                <input
                  type="text"
                  required
                  value={newPropLoc}
                  onChange={(e) => setNewPropLoc(e.target.value)}
                  placeholder="Ex: Av. Principal, Km 4 - Indaiatuba, SP"
                  className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Diária (R$)</label>
                  <input
                    type="number"
                    required
                    value={newPropRate}
                    onChange={(e) => setNewPropRate(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Máx Hóspedes</label>
                  <input
                    type="number"
                    required
                    value={newPropMaxGuests}
                    onChange={(e) => setNewPropMaxGuests(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Mín Diárias</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newPropMinNights}
                    onChange={(e) => setNewPropMinNights(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Diária Fim de Semana (Sex-Dom) (R$)</label>
                  <input
                    type="number"
                    required
                    value={newPropWeekendRate}
                    onChange={(e) => setNewPropWeekendRate(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-brand-stone font-bold block">Diária Feriados (R$)</label>
                  <input
                    type="number"
                    required
                    value={newPropHolidayRate}
                    onChange={(e) => setNewPropHolidayRate(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-brand-stone font-bold block">Nome de Marca / Empresa (Opcional)</label>
                <input
                  type="text"
                  value={newPropBrandName}
                  onChange={(e) => setNewPropBrandName(e.target.value)}
                  placeholder="Ex: Recanto dos Pinheiros Premium (deixe em branco para usar o nome da chácara)"
                  className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-brand-stone font-bold block">Instruções de Check-In (WhatsApp)</label>
                <textarea
                  rows={2}
                  value={newPropCheckInInstructions}
                  onChange={(e) => setNewPropCheckInInstructions(e.target.value)}
                  placeholder="Instruções enviadas por WhatsApp (horário de chegada, entrega das chaves, etc...)"
                  className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-brand-stone font-bold block">Regras da Casa (WhatsApp)</label>
                <textarea
                  rows={2}
                  value={newPropHouseRules}
                  onChange={(e) => setNewPropHouseRules(e.target.value)}
                  placeholder="Regras enviadas por WhatsApp (horário de silêncio, lixo, pets, etc...)"
                  className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none"
                />
              </div>

              <div className="p-4 bg-brand-sand rounded-2xl flex items-start gap-2.5 text-xs text-brand-stone leading-normal">
                <Info size={16} className="text-brand-green shrink-0 mt-0.5" />
                <p>O imóvel será criado inicialmente com uma galeria de fotos de alta qualidade e comodidades padrão. Você poderá editá-las a qualquer momento de dentro do painel!</p>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-brand-green hover:bg-brand-green-hover text-white font-extrabold text-sm rounded-xl transition-all shadow-md"
              >
                Cadastrar Chácara
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MAIN CONTAINER SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* LEFT COMPONENT: TAB NAVIGATION & PROPERTY LINK */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-5 rounded-3xl border border-brand-border shadow-sm space-y-2">
            <button
              onClick={() => setActiveTab('info')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all text-left ${activeTab === 'info' ? 'bg-brand-green text-white shadow' : 'text-brand-stone hover:bg-brand-sand'}`}
            >
              <Home size={16} />
              <span>Editar Informações</span>
            </button>
            <button
              onClick={() => setActiveTab('calendar')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all text-left ${activeTab === 'calendar' ? 'bg-brand-green text-white shadow' : 'text-brand-stone hover:bg-brand-sand'}`}
            >
              <Calendar size={16} />
              <span>Calendário e Diárias</span>
            </button>
            <button
              onClick={() => setActiveTab('bookings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all text-left ${activeTab === 'bookings' ? 'bg-brand-green text-white shadow' : 'text-brand-stone hover:bg-brand-sand'}`}
            >
              <ClipboardList size={16} />
              <span>Gerenciar Reservas</span>
              {currentProperty.bookings.filter(b => b.status === 'pending').length > 0 && (
                <span className="ml-auto bg-brand-tan text-brand-charcoal px-1.5 py-0.5 rounded-full text-[9px] font-black">
                  {currentProperty.bookings.filter(b => b.status === 'pending').length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('finance')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all text-left ${activeTab === 'finance' ? 'bg-brand-green text-white shadow' : 'text-brand-stone hover:bg-brand-sand'}`}
            >
              <DollarSign size={16} />
              <span>Financeiro</span>
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all text-left ${activeTab === 'reviews' ? 'bg-brand-green text-white shadow' : 'text-brand-stone hover:bg-brand-sand'}`}
            >
              <Star size={16} />
              <span>Comentários</span>
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all text-left ${activeTab === 'settings' ? 'bg-brand-green text-white shadow' : 'text-brand-stone hover:bg-brand-sand'}`}
            >
              <Settings size={16} />
              <span>Configurações do Site</span>
            </button>
          </div>

          {/* Client Slug Link Block */}
          <div className="bg-brand-sand/50 p-5 rounded-3xl border border-brand-border space-y-4">
            <div className="flex items-center gap-1.5 text-brand-green">
              <Link size={16} />
              <h4 className="font-bold text-xs">Link do Cliente</h4>
            </div>
            <p className="text-[11px] text-brand-stone leading-normal">
              {properties.length <= 1
                ? "Utilize este link para enviar aos clientes para simular datas e solicitar reservas:"
                : "Utilize este link para enviar aos clientes fazerem agendamentos específicos nesta chácara:"}
            </p>
            
            <div className="bg-white border border-brand-border p-3 rounded-xl flex items-center justify-between gap-2 shadow-sm">
              <span className="text-[10px] font-mono text-brand-stone truncate max-w-[130px] sm:max-w-full">
                {currentProperty.id}
              </span>
              <button
                onClick={() => copyClientLink(currentProperty.id)}
                className="p-1.5 hover:bg-brand-sand border border-brand-border rounded-lg text-brand-green transition-colors flex items-center gap-1 shrink-0"
                title="Copiar link"
              >
                {copiedSlug === currentProperty.id ? <Check size={14} className="text-brand-green" /> : <Copy size={14} />}
                <span className="text-[9px] font-bold uppercase tracking-wider">{copiedSlug === currentProperty.id ? 'Copiado!' : 'Copiar'}</span>
              </button>
            </div>

            {/* QR Code Section */}
            {qrCodeUrl && (
              <div className="bg-white border border-brand-border p-3.5 rounded-2xl flex flex-col items-center gap-2.5 shadow-sm">
                <div 
                  onClick={() => setShowQrModal(true)}
                  className="w-24 h-24 p-1.5 bg-brand-sand hover:bg-brand-sand-hover rounded-xl border border-brand-border flex items-center justify-center cursor-pointer transition-all hover:scale-105"
                  title="Clique para ampliar o QR Code"
                >
                  <img src={qrCodeUrl} alt="QR Code" className="w-full h-full object-contain" />
                </div>
                <div className="flex gap-2 w-full">
                  <button
                    onClick={() => setShowQrModal(true)}
                    className="flex-1 py-1.5 px-2 bg-brand-green hover:bg-brand-green-hover text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <QrCode size={12} />
                    <span>Ampliar</span>
                  </button>
                  <a
                    href={qrCodeUrl}
                    download={`qrcode-${currentProperty.id}.png`}
                    className="py-1.5 px-2.5 bg-brand-sand hover:bg-brand-sand-hover border border-brand-border rounded-lg text-[10px] font-bold text-brand-charcoal flex items-center justify-center gap-1 transition-colors text-center"
                    title="Baixar imagem do QR Code"
                  >
                    <Download size={12} />
                    <span>Baixar</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COMPONENT: DETAILED VIEW CONTAINER */}
        <div className="lg:col-span-3">
          <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm min-h-[450px]">
            
            {/* TAB: GENERAL PROPERTIES INFO EDIT */}
            {activeTab === 'info' && (
              <div className="space-y-6">
                {showDeleteConfirm ? (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-3 animate-fade-in mb-4">
                    <div className="flex items-start gap-2 text-rose-800">
                      <Trash2 size={16} className="shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-bold text-xs">Excluir Chácara Permanentemente?</h4>
                        <p className="text-[11px] text-rose-600 leading-normal mt-0.5">
                          Tem certeza de que deseja excluir a chácara <strong>"{currentProperty.name}"</strong>? Esta ação é irreversível e apagará todas as agendas, chats e avaliações registradas.
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(false)}
                        className="px-3 py-1.5 bg-white border border-rose-200 hover:bg-rose-50 rounded-xl text-rose-700 transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={confirmDeleteProperty}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition-colors cursor-pointer"
                      >
                        Sim, Excluir de Vez!
                      </button>
                    </div>
                  </div>
                ) : showActiveToggleConfirm ? (
                  <div className={`p-4 rounded-2xl space-y-3 animate-fade-in mb-4 border ${
                    currentProperty.isActive !== false 
                      ? 'bg-amber-50 border-amber-200 text-amber-800' 
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}>
                    <div className="flex items-start gap-2">
                      {currentProperty.isActive !== false ? (
                        <EyeOff size={16} className="shrink-0 mt-0.5 text-amber-600 animate-pulse" />
                      ) : (
                        <Eye size={16} className="shrink-0 mt-0.5 text-emerald-600 animate-pulse" />
                      )}
                      <div>
                        <h4 className="font-bold text-xs">
                          {currentProperty.isActive !== false ? 'Inativar Chácara Temporariamente?' : 'Ativar Chácara?'}
                        </h4>
                        <p className={`text-[11px] leading-normal mt-0.5 ${
                          currentProperty.isActive !== false ? 'text-amber-600' : 'text-emerald-600'
                        }`}>
                          {currentProperty.isActive !== false 
                            ? `A chácara "${currentProperty.name}" será ocultada temporariamente do site e não poderá ser reservada por clientes, mas continuará disponível neste painel administrativo para quando você desejar reativá-la.`
                            : `A chácara "${currentProperty.name}" voltará a ser exibida na listagem principal do site e ficará disponível para simulação e novas solicitações de reservas por novos clientes.`
                          }
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setShowActiveToggleConfirm(false)}
                        className={`px-3 py-1.5 bg-white border rounded-xl transition-colors cursor-pointer ${
                          currentProperty.isActive !== false 
                            ? 'border-amber-200 text-amber-700 hover:bg-amber-50' 
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={confirmToggleActiveStatus}
                        className={`px-3 py-1.5 text-white rounded-xl transition-colors cursor-pointer ${
                          currentProperty.isActive !== false 
                            ? 'bg-amber-600 hover:bg-amber-700 shadow-md' 
                            : 'bg-emerald-600 hover:bg-emerald-700 shadow-md'
                        }`}
                      >
                        {currentProperty.isActive !== false ? 'Confirmar Inativação' : 'Confirmar Ativação'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pb-4 border-b border-brand-border flex-wrap gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-brand-charcoal">Editar Informações da Propriedade</h3>
                        {currentProperty.isActive === false && (
                          <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[9px] font-black uppercase rounded-full animate-pulse">Inativa</span>
                        )}
                      </div>
                      <p className="text-xs text-brand-stone">Edite as descrições, valores, mapas e imagens</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowActiveToggleConfirm(true)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          currentProperty.isActive !== false
                            ? 'text-amber-600 hover:text-white hover:bg-amber-600 border border-amber-200 hover:border-amber-600'
                            : 'text-emerald-600 hover:text-white hover:bg-emerald-600 border border-emerald-200 hover:border-emerald-600'
                        }`}
                      >
                        {currentProperty.isActive !== false ? <EyeOff size={13} /> : <Eye size={13} />}
                        <span>{currentProperty.isActive !== false ? 'Inativar Chácara' : 'Ativar Chácara'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-rose-600 hover:text-white hover:bg-rose-600 border border-rose-200 hover:border-rose-600 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Excluir Chácara</span>
                      </button>
                    </div>
                  </div>
                )}

                {properties.length > 1 && (
                  <div className="p-5 bg-brand-sand/50 rounded-2xl border border-brand-border space-y-3 mb-4 animate-fade-in">
                    <div>
                      <h4 className="text-xs font-extrabold text-brand-charcoal uppercase tracking-wider">Nome Comercial do Topo</h4>
                      <p className="text-[11px] text-brand-stone leading-relaxed">
                        Como você possui mais de um imóvel cadastrado, defina aqui o nome que aparecerá no cabeçalho superior de todo o site.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 max-w-md">
                      <input
                        type="text"
                        value={tempGlobalTitle}
                        onChange={(e) => setTempGlobalTitle(e.target.value)}
                        placeholder="Ex: Minhas Chácaras Premium"
                        className="flex-1 px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal font-semibold"
                      />
                      <button
                        type="button"
                        onClick={handleSaveGlobalTitle}
                        className="px-4 py-2 bg-brand-green hover:bg-brand-green-hover text-white rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95"
                      >
                        Salvar Nome do Topo
                      </button>
                    </div>
                  </div>
                )}

                {currentProperty.isActive === false && (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-amber-800 animate-fade-in mb-4">
                    <EyeOff size={16} className="shrink-0 mt-0.5 text-amber-600" />
                    <div>
                      <h4 className="font-bold text-xs">Esta chácara está INATIVA temporariamente</h4>
                      <p className="text-[11px] text-amber-600 leading-normal mt-0.5">
                        Ela não aparecerá na listagem principal do site para novos clientes, mas você ainda pode visualizá-la e reativá-la clicando no botão "Ativar Chácara" acima a qualquer momento.
                      </p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSaveInfo} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Nome da Chácara</label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Diária Semanal (Seg a Qui) (R$)</label>
                      <input
                        type="number"
                        required
                        value={editRate}
                        onChange={(e) => setEditRate(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal font-semibold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Diária Fim de Semana (Sex a Dom) (R$)</label>
                      <input
                        type="number"
                        required
                        value={editWeekendRate}
                        onChange={(e) => setEditWeekendRate(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Diária Feriados e Datas Especiais (R$)</label>
                      <input
                        type="number"
                        required
                        value={editHolidayRate}
                        onChange={(e) => setEditHolidayRate(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal font-semibold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-brand-stone font-bold block">Descrição Detalhada</label>
                    <textarea
                      rows={5}
                      required
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-brand-stone font-bold block">Endereço de Localização</label>
                    <input
                      type="text"
                      required
                      value={editLoc}
                      onChange={(e) => setEditLoc(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Latitude do Mapa</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={editLat}
                        onChange={(e) => setEditLat(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Longitude do Mapa</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={editLng}
                        onChange={(e) => setEditLng(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Limite de Hóspedes</label>
                      <input
                        type="number"
                        required
                        value={editMaxGuests}
                        onChange={(e) => setEditMaxGuests(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Mínimo de Diárias</label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={editMinNights}
                        onChange={(e) => setEditMinNights(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Taxa de Limpeza Única (R$)</label>
                      <input
                        type="number"
                        required
                        min="0"
                        value={editCleaningFee}
                        onChange={(e) => setEditCleaningFee(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal font-semibold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-brand-stone font-bold block">Comodidades (Separadas por vírgula)</label>
                    <input
                      type="text"
                      value={editAmenities}
                      onChange={(e) => setEditAmenities(e.target.value)}
                      placeholder="Piscina, Churrasqueira, Wi-Fi de 500 Mega, Lareira, Permite Pets"
                      className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="space-y-1 sm:col-span-1">
                      <label className="text-xs text-brand-stone font-bold block">Nome da Marca / Chácara (Topo)</label>
                      <input
                        type="text"
                        value={editBrandName}
                        onChange={(e) => setEditBrandName(e.target.value)}
                        placeholder="Ex: Recanto do Sol"
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-1">
                      <label className="text-xs text-brand-stone font-bold block">Instruções de Check-In (WhatsApp)</label>
                      <textarea
                        rows={3}
                        value={editCheckInInstructions}
                        onChange={(e) => setEditCheckInInstructions(e.target.value)}
                        placeholder="Como chegar, localização do condomínio, chaves..."
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none leading-relaxed"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-1">
                      <label className="text-xs text-brand-stone font-bold block">Regras da Casa (WhatsApp)</label>
                      <textarea
                        rows={3}
                        value={editHouseRules}
                        onChange={(e) => setEditHouseRules(e.target.value)}
                        placeholder="Som alto, lixo, piscina, pets..."
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none leading-relaxed"
                      />
                    </div>
                  </div>

                  {/* IMAGES LIST MANAGER */}
                  <div className="space-y-3 pt-4 border-t border-brand-border">
                    <label className="text-xs text-brand-stone font-bold block">Gerenciar Fotos ({editImages.length} fotos)</label>
                    
                    {/* File Upload Area Drag & Drop */}
                    <div className="bg-brand-sand/40 border-2 border-dashed border-brand-border hover:border-brand-green/30 hover:bg-brand-sand/60 rounded-2xl p-6 text-center space-y-2 transition-all relative">
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        disabled={isUploading}
                      />
                      <div className="flex flex-col items-center justify-center space-y-2 pointer-events-none">
                        <div className="w-10 h-10 bg-white border border-brand-border rounded-full flex items-center justify-center text-brand-green shadow-sm">
                          {isUploading ? (
                            <RefreshCw className="animate-spin text-brand-green" size={18} />
                          ) : (
                            <Plus className="text-brand-green" size={18} />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-brand-charcoal">
                            {isUploading ? 'Enviando fotos...' : 'Clique ou arraste fotos aqui para fazer upload'}
                          </p>
                          <p className="text-[10px] text-brand-stone mt-0.5">Formatos suportados: PNG, JPG, JPEG, WEBP. Selecione várias de uma vez!</p>
                        </div>
                      </div>
                    </div>

                    {/* Image grid pre-view with Delete */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[180px] overflow-y-auto p-1.5 bg-brand-sand rounded-2xl border border-brand-border">
                      {editImages.map((img, index) => (
                        <div key={index} className="group relative aspect-video bg-white border border-brand-border rounded-xl overflow-hidden shadow-sm">
                          <img src={img} alt={`Slide ${index}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(index)}
                            className="absolute top-1 right-1 p-1 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors shadow"
                            title="Remover foto"
                          >
                            <Trash2 size={12} />
                          </button>
                          <span className="absolute bottom-1 left-1 bg-brand-charcoal/60 text-white px-1.5 py-0.5 rounded text-[8px] font-mono">
                            #{index + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* IDENTIFICAÇÃO DO ANFITRIÃO / PROPRIETÁRIO */}
                  <div className="pt-6 border-t border-brand-border space-y-4">
                    <div>
                      <h4 className="text-sm font-black text-brand-charcoal uppercase tracking-tight">Identificação do Anfitrião / Proprietário</h4>
                      <p className="text-[11px] text-brand-stone">Preencha estes campos se desejar se identificar para o seu cliente na página oficial da chácara.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1 md:col-span-1">
                        <label className="text-xs text-brand-stone font-bold block">Nome do Anfitrião</label>
                        <input
                          type="text"
                          value={editOwnerName}
                          onChange={(e) => setEditOwnerName(e.target.value)}
                          placeholder="Ex: Cristiane Oliveira"
                          className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                        />
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs text-brand-stone font-bold block">Foto do Anfitrião</label>
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 bg-brand-sand border border-brand-border rounded-full flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                            {editOwnerPhoto ? (
                              <img src={editOwnerPhoto} alt="Foto do Anfitrião" className="w-full h-full object-cover" />
                            ) : (
                              <User size={24} className="text-brand-stone" />
                            )}
                          </div>
                          
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center gap-2">
                              <div className="relative">
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handleHostPhotoUpload}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  title="Fazer upload de foto"
                                />
                                <button
                                  type="button"
                                  className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-brand-sand text-brand-charcoal border border-brand-border text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer"
                                >
                                  <Upload size={13} />
                                  <span>Fazer Upload de Foto</span>
                                </button>
                              </div>

                              {editOwnerPhoto && (
                                <button
                                  type="button"
                                  onClick={() => setEditOwnerPhoto('')}
                                  className="text-xs text-rose-600 hover:text-rose-700 font-bold px-2 py-1 transition-colors"
                                >
                                  Remover
                                </button>
                              )}
                            </div>
                            <span className="text-[10px] text-brand-stone">Formato recomendado: Quadrado (1080x1080). Será redimensionado e otimizado automaticamente!</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-brand-stone font-bold block">WhatsApp do Anfitrião</label>
                        <input
                          type="text"
                          value={editOwnerPhone}
                          onChange={(e) => setEditOwnerPhone(formatBrazilianPhone(e.target.value))}
                          placeholder="Ex: (11) 99999-8888"
                          className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                        />
                        <span className="text-[10px] text-brand-stone block">Usado para receber mensagens de dúvidas diretamente no seu WhatsApp.</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Apresentação / Descrição Curta (Bio)</label>
                      <textarea
                        rows={3}
                        value={editOwnerBio}
                        onChange={(e) => setEditOwnerBio(e.target.value)}
                        placeholder="Ex: Olá! Sou a Cristiane. Tenho muito prazer em compartilhar nosso recanto com vocês. Sejam bem-vindos!"
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none leading-relaxed"
                      />
                    </div>
                  </div>

                  {/* SELEÇÃO DE ITENS VISÍVEIS NO LINK DO CLIENTE */}
                  <div className="pt-6 border-t border-brand-border space-y-4">
                    <div>
                      <h4 className="text-sm font-black text-brand-charcoal uppercase tracking-tight">O que mostrar no link do cliente</h4>
                      <p className="text-[11px] text-brand-stone">Marque cada item ou categoria de comodidades/regras que você deseja exibir na página oficial para o seu cliente:</p>
                    </div>

                    <div className="bg-brand-sand/30 border border-brand-border rounded-2xl p-5 space-y-6 max-h-[400px] overflow-y-auto">
                      {AMENITY_GROUPS.map((group) => {
                        const customItems = editCustomCategoryItems[group.category] || [];
                        const allGroupItems = [...group.items, ...customItems];
                        const groupKeys = allGroupItems.map(item => item.key);
                        const isAllGroupChecked = groupKeys.every(key => editVisibleItems[key]);

                        const handleToggleGroup = (checked: boolean) => {
                          const updated = { ...editVisibleItems };
                          groupKeys.forEach(key => {
                            updated[key] = checked;
                          });
                          setEditVisibleItems(updated);
                        };

                        return (
                          <div key={group.category} className="space-y-3 pb-4 last:pb-0 last:border-0 border-b border-brand-border/60">
                            <div className="flex items-center justify-between">
                              <h5 className="text-xs font-bold text-brand-charcoal uppercase tracking-wide">{group.category}</h5>
                              <button
                                type="button"
                                onClick={() => handleToggleGroup(!isAllGroupChecked)}
                                className="text-[10px] text-brand-green hover:underline font-bold"
                              >
                                {isAllGroupChecked ? "Desmarcar Todos" : "Marcar Todos"}
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {allGroupItems.map((item) => (
                                <label key={item.key} className="flex items-start gap-2.5 p-2 bg-white hover:bg-brand-sand/40 border border-brand-border/40 rounded-xl cursor-pointer transition-colors text-xs text-brand-charcoal">
                                  <input
                                    type="checkbox"
                                    checked={!!editVisibleItems[item.key]}
                                    onChange={(e) => {
                                      setEditVisibleItems({
                                        ...editVisibleItems,
                                        [item.key]: e.target.checked
                                      });
                                    }}
                                    className="mt-0.5 rounded border-brand-border text-brand-green focus:ring-brand-green"
                                  />
                                  <span>{item.label}</span>
                                </label>
                              ))}
                            </div>

                            {/* Form to add custom item to this category */}
                            <div className="mt-2 pt-1">
                              {activeInputCategory === group.category ? (
                                <div className="flex items-center gap-2 max-w-xs">
                                  <input
                                    type="text"
                                    placeholder="Nova comodidade..."
                                    value={newAmenityInputs[group.category] || ""}
                                    onChange={(e) => setNewAmenityInputs({
                                      ...newAmenityInputs,
                                      [group.category]: e.target.value
                                    })}
                                    className="px-2.5 py-1 text-xs border border-brand-border rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-green bg-white text-brand-charcoal w-full"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const val = (newAmenityInputs[group.category] || "").trim();
                                      if (val) {
                                        const cleanKey = "custom_" + val.toLowerCase()
                                          .normalize('NFD')
                                          .replace(/[\u0300-\u036f]/g, '')
                                          .replace(/[^a-z0-9]+/g, '_');
                                        
                                        const newItem = { key: cleanKey, label: val };
                                        const existingCustom = editCustomCategoryItems[group.category] || [];
                                        
                                        // Avoid duplicate keys
                                        if (!existingCustom.some(x => x.key === cleanKey) && !group.items.some(x => x.key === cleanKey)) {
                                          const updatedCustom = [...existingCustom, newItem];
                                          const newCustomCategoryItems = {
                                            ...editCustomCategoryItems,
                                            [group.category]: updatedCustom
                                          };
                                          setEditCustomCategoryItems(newCustomCategoryItems);
                                          
                                          setEditVisibleItems({
                                            ...editVisibleItems,
                                            [cleanKey]: true
                                          });
                                        }
                                        
                                        setNewAmenityInputs({
                                          ...newAmenityInputs,
                                          [group.category]: ""
                                        });
                                      }
                                      setActiveInputCategory(null);
                                    }}
                                    className="px-2.5 py-1 bg-brand-green text-white text-[10px] font-bold rounded-lg hover:bg-brand-green-hover cursor-pointer whitespace-nowrap"
                                  >
                                    Adicionar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveInputCategory(null);
                                      setNewAmenityInputs({
                                        ...newAmenityInputs,
                                        [group.category]: ""
                                      });
                                    }}
                                    className="px-2 py-1 text-brand-stone text-[10px] hover:underline font-semibold cursor-pointer whitespace-nowrap"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setActiveInputCategory(group.category)}
                                  className="text-[10px] text-brand-green hover:underline font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Plus size={10} />
                                  <span>Adicionar item personalizado</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex items-center gap-2 px-5 py-3 bg-brand-green hover:bg-brand-green-hover text-white font-extrabold text-sm rounded-xl shadow-md transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed disabled:scale-100"
                  >
                    {isSaving ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Save size={16} />
                    )}
                    <span>{isSaving ? "Salvando..." : "Salvar Alterações Gerais"}</span>
                  </button>
                </form>
              </div>
            )}

            {/* TAB: CALENDAR BLOCKED DATES & CUSTOM RATES */}
            {activeTab === 'calendar' && (
              <div className="space-y-8">
                <div>
                  <h3 className="text-lg font-bold text-brand-charcoal">Calendário, Diárias e Bloqueios</h3>
                  <p className="text-xs text-brand-stone">Gerencie datas disponíveis, bloqueios fixos e preços das diárias sazonais</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Left block: Custom Rates */}
                  <div className="space-y-4 bg-brand-sand/50 p-5 rounded-2xl border border-brand-border">
                    <h4 className="font-bold text-brand-charcoal text-sm flex items-center gap-1.5">
                      <DollarSign className="text-brand-tan" size={16} />
                      <span>Definir Diária Sazonal (Preço Especial)</span>
                    </h4>
                    <p className="text-xs text-brand-stone">Defina valores diferenciados para feriados, finais de semana ou épocas comemorativas.</p>
                    
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[10px] text-brand-stone font-bold uppercase">Data</label>
                          <input
                            type="date"
                            value={customRateDate}
                            onChange={(e) => setCustomRateDate(e.target.value)}
                            className="w-full bg-white px-3 py-2 text-xs border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-brand-stone font-bold uppercase">Valor da Diária (R$)</label>
                          <input
                            type="number"
                            value={customRateVal || ''}
                            onChange={(e) => setCustomRateVal(Number(e.target.value))}
                            placeholder="Ex: 1500"
                            className="w-full bg-white px-3 py-2 text-xs border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddCustomRate}
                        className="w-full py-2.5 bg-brand-green hover:bg-brand-green-hover text-white font-bold text-xs rounded-xl shadow-sm transition-colors"
                      >
                        Salvar Tarifa Sazonal
                      </button>
                    </div>

                    {/* Active custom rates lists */}
                    <div className="pt-4 border-t border-brand-border">
                      <h5 className="text-xs font-bold text-brand-charcoal mb-2">Tarifas Sazonais Ativas:</h5>
                      <div className="max-h-40 overflow-y-auto space-y-1.5">
                        {currentProperty.customRates && Object.keys(currentProperty.customRates).length > 0 ? (
                          Object.entries(currentProperty.customRates).sort().map(([date, val]) => (
                            <div key={date} className="flex justify-between items-center bg-white border border-brand-border p-2.5 rounded-xl text-xs">
                              <span className="font-semibold text-brand-charcoal">
                                {new Date(date + 'T00:00:00').toLocaleDateString('pt-BR')}
                              </span>
                              <div className="flex items-center gap-3">
                                <span className="font-extrabold text-brand-tan">R$ {val}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCustomRate(date)}
                                  className="text-brand-stone hover:text-rose-600"
                                  title="Remover tarifa"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-[11px] text-brand-stone italic">Nenhum preço diferenciado cadastrado. Utilizando tarifa padrão de R$ {currentProperty.dailyRate} para todos os dias.</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right block: Block Dates */}
                  <div className="space-y-4 bg-brand-sand/50 p-5 rounded-2xl border border-brand-border">
                    <h4 className="font-bold text-brand-charcoal text-sm flex items-center gap-1.5">
                      <Calendar className="text-brand-green" size={16} />
                      <span>Bloquear Datas da Agenda</span>
                    </h4>
                    <p className="text-xs text-brand-stone">Bloqueie datas em que o imóvel estará em manutenção, para uso próprio ou indisponível.</p>
                    
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={blockDateVal}
                        onChange={(e) => setBlockDateVal(e.target.value)}
                        className="flex-1 bg-white px-3 py-2 text-xs border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20"
                      />
                      <button
                        type="button"
                        onClick={handleAddBlockDate}
                        className="px-4 py-2.5 bg-brand-green hover:bg-brand-green-hover text-white font-bold text-xs rounded-xl shrink-0"
                      >
                        Bloquear Data
                      </button>
                    </div>

                    {/* Active blocked list */}
                    <div className="pt-4 border-t border-brand-border font-sans">
                      <h5 className="text-xs font-bold text-brand-charcoal mb-2">Datas Bloqueadas/Reservadas ({currentProperty.unavailableDates.length}):</h5>
                      <div className="max-h-40 overflow-y-auto space-y-1.5">
                        {currentProperty.unavailableDates && currentProperty.unavailableDates.length > 0 ? (
                          currentProperty.unavailableDates.sort().map((date) => (
                            <div key={date} className="flex justify-between items-center bg-white border border-brand-border p-2.5 rounded-xl text-xs">
                              <span className="font-semibold text-brand-charcoal">
                                {new Date(date + 'T00:00:00').toLocaleDateString('pt-BR')}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] font-semibold bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full uppercase border border-rose-100">Indisponível</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveBlockDate(date)}
                                  className="text-brand-stone hover:text-rose-600"
                                  title="Desbloquear data"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-[11px] text-brand-stone italic">Nenhuma data indisponível cadastrada. Todo o calendário está livre!</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: GERENCIAR RESERVAS / BOOKINGS */}
            {activeTab === 'bookings' && (
              <div className="space-y-6 animate-fade-in">
                {/* Header and View Selector */}
                <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-brand-border">
                  <div>
                    <h3 className="text-lg font-bold text-brand-charcoal">Gerenciar Solicitações de Reservas</h3>
                    <p className="text-xs text-brand-stone">Aprove, confirme ou cancele os agendamentos realizados pelos clientes</p>
                  </div>

                  <div className="flex bg-brand-sand p-1 rounded-xl border border-brand-border">
                    <button
                      type="button"
                      onClick={() => setBookingViewMode('list')}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        bookingViewMode === 'list' ? 'bg-white text-brand-green shadow-sm' : 'text-brand-stone hover:text-brand-charcoal'
                      }`}
                    >
                      <List size={14} />
                      <span>Visualização em Lista</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookingViewMode('calendar')}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        bookingViewMode === 'calendar' ? 'bg-white text-brand-green shadow-sm' : 'text-brand-stone hover:text-brand-charcoal'
                      }`}
                    >
                      <Calendar size={14} />
                      <span>Formato de Calendário</span>
                    </button>
                  </div>
                </div>

                {/* LIST VIEW */}
                {bookingViewMode === 'list' && (
                  <div className="overflow-x-auto border border-brand-border rounded-2xl bg-white shadow-sm">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-brand-sand border-b border-brand-border text-xs font-bold text-brand-stone uppercase">
                          <th className="p-4">Cliente</th>
                          <th className="p-4">WhatsApp</th>
                          <th className="p-4">Datas</th>
                          <th className="p-4">Orçamento</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border text-xs">
                        {currentProperty.bookings && currentProperty.bookings.length > 0 ? (
                          currentProperty.bookings.map((booking) => (
                            <tr key={booking.id} className="hover:bg-brand-sand/50 transition-colors">
                              <td className="p-4">
                                <div className="flex flex-col">
                                  <span className="font-bold text-brand-charcoal text-sm">{booking.clientName}</span>
                                  <span className="text-[10px] text-brand-stone">{booking.clientEmail || 'Sem email'}</span>
                                </div>
                              </td>
                              <td className="p-4 font-mono font-medium text-brand-stone">
                                <div className="flex items-center gap-1.5">
                                  <span>{booking.clientPhone}</span>
                                  <a
                                    href={getWhatsAppTemplateUrl(booking)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-colors border border-emerald-100"
                                    title="Enviar Instruções e Regras por WhatsApp"
                                  >
                                    <MessageSquare size={11} />
                                  </a>
                                </div>
                              </td>
                              <td className="p-4">
                                <span className="font-semibold text-brand-stone">
                                  {new Date(booking.startDate + 'T00:00:00').toLocaleDateString('pt-BR')} até {new Date(booking.endDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                                </span>
                              </td>
                              <td className="p-4 font-black text-brand-green">R$ {booking.totalPrice}</td>
                              <td className="p-4">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border ${
                                  booking.status === 'confirmed' ? 'bg-brand-sand text-brand-green border-brand-green/20' :
                                  booking.status === 'cancelled' ? 'bg-rose-50 text-rose-700 border-rose-100' :
                                  'bg-amber-50 text-amber-700 border-amber-100'
                                }`}>
                                  {booking.status === 'confirmed' ? 'Confirmada' :
                                   booking.status === 'cancelled' ? 'Cancelada' :
                                   'Pendente'}
                                </span>
                              </td>
                              <td className="p-4 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => setSelectedBookingDetail(booking)}
                                    className="p-1.5 bg-brand-sand text-brand-stone border border-brand-border rounded-lg hover:bg-brand-sand/80 hover:text-brand-charcoal transition-colors cursor-pointer"
                                    title="Ver Ficha Completa"
                                  >
                                    <Eye size={14} />
                                  </button>
                                  {booking.status !== 'confirmed' && (
                                    <button
                                      onClick={() => handleUpdateBookingStatus(booking.id, 'confirmed')}
                                      className="p-1.5 bg-brand-sand text-brand-green border border-brand-border rounded-lg hover:bg-brand-sand/80 transition-colors cursor-pointer"
                                      title="Confirmar Reserva"
                                    >
                                      <Check size={14} />
                                    </button>
                                  )}
                                  {booking.status !== 'cancelled' && (
                                    <button
                                      onClick={() => handleUpdateBookingStatus(booking.id, 'cancelled')}
                                      className="p-1.5 bg-rose-50 text-rose-700 rounded-lg hover:bg-rose-100 transition-colors cursor-pointer"
                                      title="Cancelar Reserva"
                                    >
                                      <X size={14} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={6} className="text-center py-12 text-brand-stone font-medium">
                              Nenhuma reserva registrada para este imóvel ainda.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* CALENDAR VIEW */}
                {bookingViewMode === 'calendar' && (
                  <div className="bg-white border border-brand-border rounded-2xl p-5 shadow-sm space-y-4">
                    {/* Calendar Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-brand-border">
                      <button
                        type="button"
                        onClick={handlePrevBMonth}
                        className="p-1.5 hover:bg-brand-sand border border-brand-border rounded-lg text-brand-stone hover:text-brand-charcoal transition-colors cursor-pointer"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <h4 className="text-sm font-black text-brand-charcoal uppercase tracking-wider">
                        {bMonthNames[bMonth]} de {bYear}
                      </h4>
                      <button
                        type="button"
                        onClick={handleNextBMonth}
                        className="p-1.5 hover:bg-brand-sand border border-brand-border rounded-lg text-brand-stone hover:text-brand-charcoal transition-colors cursor-pointer"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>

                    {/* Weekday Titles */}
                    <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-extrabold text-brand-stone uppercase tracking-wider">
                      <div>Dom</div>
                      <div>Seg</div>
                      <div>Ter</div>
                      <div>Qua</div>
                      <div>Qui</div>
                      <div>Sex</div>
                      <div>Sáb</div>
                    </div>

                    {/* Days Grid */}
                    <div className="grid grid-cols-7 gap-2">
                      {/* Left space padding */}
                      {Array.from({ length: bFirstDay }).map((_, i) => (
                        <div key={`empty-${i}`} className="aspect-square bg-brand-sand/10 rounded-xl border border-brand-border/10" />
                      ))}

                      {/* Month Days */}
                      {Array.from({ length: bDaysInMonth }).map((_, i) => {
                        const dayNum = i + 1;
                        const dayStr = `${bYear}-${String(bMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                        const bActive = getBookingForDate(dayStr);
                        const isBlocked = currentProperty.unavailableDates?.includes(dayStr) && !bActive;

                        return (
                          <div
                            key={`day-${dayNum}`}
                            className={`aspect-square p-2 border rounded-xl flex flex-col justify-between transition-all select-none relative group ${
                              bActive
                                ? bActive.status === 'confirmed'
                                  ? 'bg-brand-sand/40 border-brand-green/30 text-brand-green hover:bg-brand-sand cursor-pointer'
                                  : 'bg-amber-50/40 border-amber-200 text-amber-800 hover:bg-amber-50 cursor-pointer'
                                : isBlocked
                                ? 'bg-brand-sand/50 border-brand-border text-brand-stone opacity-75'
                                : 'bg-white border-brand-border text-brand-charcoal hover:border-brand-green/50'
                            }`}
                            onClick={() => bActive && setSelectedBookingDetail(bActive)}
                          >
                            <span className="text-[10px] font-black group-hover:scale-105 transition-transform">
                              {dayNum}
                            </span>

                            {bActive && (
                              <div className="text-[8px] sm:text-[9px] font-black leading-tight tracking-tight truncate max-w-full">
                                <div className="flex items-center gap-1">
                                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    bActive.status === 'confirmed' ? 'bg-brand-green' : 'bg-amber-500'
                                  }`} />
                                  <span className="truncate">{bActive.clientName.split(' ')[0]}</span>
                                </div>
                              </div>
                            )}

                            {isBlocked && (
                              <div className="text-[8px] font-bold text-brand-stone leading-tight tracking-tight uppercase truncate">
                                Bloqueado
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Calendar legend */}
                    <div className="flex gap-4 pt-3 border-t border-brand-border flex-wrap text-[10px] font-bold uppercase tracking-wider text-brand-stone">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-brand-sand text-brand-green border border-brand-green/20 rounded-md" />
                        <span>Reserva Confirmada</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-amber-50 border border-amber-200 rounded-md" />
                        <span>Reserva Pendente</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-brand-sand/50 border border-brand-border rounded-md" />
                        <span>Bloqueio Manual</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB: REVIEWS MODERATOR */}
            {activeTab === 'reviews' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-brand-charcoal">Avaliações e Moderação de Feedbacks</h3>
                  <p className="text-xs text-brand-stone">Visualize as opiniões enviadas pelos clientes</p>
                </div>

                <div className="space-y-4">
                  {currentProperty.reviews && currentProperty.reviews.length > 0 ? (
                    currentProperty.reviews.map((rev) => (
                      <div key={rev.id} className="p-4 border border-brand-border rounded-2xl flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-brand-charcoal text-sm">{rev.authorName}</span>
                            <div className="flex gap-0.5 text-brand-tan">
                              {Array.from({ length: rev.rating }).map((_, i) => (
                                <Star key={i} size={11} fill="currentColor" />
                              ))}
                            </div>
                            <span className="text-[10px] text-brand-stone font-mono">
                              {new Date(rev.createdAt).toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                          <p className="text-brand-stone text-xs leading-relaxed italic">
                            "{rev.comment}"
                          </p>
                        </div>
                        {/* Option to delete review if needed as admin */}
                        <button
                          onClick={async () => {
                            if (deletingReviewId === rev.id) {
                              const updatedReviews = currentProperty.reviews.filter(r => r.id !== rev.id);
                              try {
                                await api.saveProperty({ ...currentProperty, reviews: updatedReviews });
                                showToast('Avaliação excluída com sucesso.');
                                onRefreshData();
                                setDeletingReviewId(null);
                              } catch (err) { console.error(err); }
                            } else {
                              setDeletingReviewId(rev.id);
                              setTimeout(() => setDeletingReviewId(curr => curr === rev.id ? null : curr), 4000);
                            }
                          }}
                          className="p-1.5 text-brand-stone hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap"
                          title="Excluir feedback"
                        >
                          {deletingReviewId === rev.id ? (
                            <span className="text-[10px] bg-rose-600 text-white font-black px-1.5 py-0.5 rounded animate-pulse">Confirmar?</span>
                          ) : (
                            <Trash2 size={13} />
                          )}
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-brand-stone text-sm">
                      Nenhuma avaliação recebida para este imóvel ainda.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: FINANCEIRO PANEL */}
            {activeTab === 'finance' && (
              <div className="space-y-8 animate-fade-in text-left">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-brand-charcoal">Painel Financeiro</h3>
                    <p className="text-xs text-brand-stone">Monitore receitas, despesas, faturamento e lucro líquido de {currentProperty.name}</p>
                  </div>
                  <div className="flex items-center gap-2 bg-brand-sand/50 px-3 py-1.5 rounded-xl border border-brand-border text-xs font-bold text-brand-stone">
                    <span className="w-2 h-2 rounded-full bg-brand-green animate-pulse"></span>
                    <span>Sincronizado com Firestore</span>
                  </div>
                </div>

                {/* CALCULATIONS */}
                {(() => {
                  const bookings = currentProperty.bookings || [];
                  const expenses = currentProperty.expenses || [];

                  const totalConfirmed = bookings
                    .filter(b => b.status === 'confirmed')
                    .reduce((acc, b) => acc + b.totalPrice, 0);

                  const totalPending = bookings
                    .filter(b => b.status === 'pending')
                    .reduce((acc, b) => acc + b.totalPrice, 0);

                  const totalExpenses = expenses.reduce((acc, e) => acc + e.value, 0);
                  const netProfit = totalConfirmed - totalExpenses;

                  const confirmedCount = bookings.filter(b => b.status === 'confirmed').length;
                  const pendingCount = bookings.filter(b => b.status === 'pending').length;

                  // Monthly aggregation
                  const monthNamesPT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
                  const monthlyData: Record<string, { monthKey: string; monthLabel: string; revenue: number; expenses: number }> = {};

                  bookings.forEach(b => {
                    if (b.status === 'confirmed') {
                      const parts = b.startDate.split('-');
                      if (parts.length >= 2) {
                        const year = parts[0];
                        const monthIdx = parseInt(parts[1], 10) - 1;
                        const key = `${year}-${parts[1]}`;
                        const label = `${monthNamesPT[monthIdx]} / ${year}`;
                        if (!monthlyData[key]) {
                          monthlyData[key] = { monthKey: key, monthLabel: label, revenue: 0, expenses: 0 };
                        }
                        monthlyData[key].revenue += b.totalPrice;
                      }
                    }
                  });

                  expenses.forEach(e => {
                    const parts = e.date.split('-');
                    if (parts.length >= 2) {
                      const year = parts[0];
                      const monthIdx = parseInt(parts[1], 10) - 1;
                      const key = `${year}-${parts[1]}`;
                      const label = `${monthNamesPT[monthIdx]} / ${year}`;
                      if (!monthlyData[key]) {
                        monthlyData[key] = { monthKey: key, monthLabel: label, revenue: 0, expenses: 0 };
                      }
                      monthlyData[key].expenses += e.value;
                    }
                  });

                  const sortedMonths = Object.values(monthlyData).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
                  const maxVal = Math.max(...sortedMonths.map(m => Math.max(m.revenue, m.expenses)), 100);

                  return (
                    <div className="space-y-8">
                      {/* 1. KEY METRICS CARDS */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white p-5 rounded-2xl border border-brand-border shadow-sm flex flex-col justify-between hover:border-brand-green/30 transition-all">
                          <div className="space-y-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-brand-stone">Receita Confirmada</span>
                            <h4 className="text-xl font-black text-brand-green leading-none">R$ {totalConfirmed.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h4>
                          </div>
                          <p className="text-[10px] text-brand-stone font-bold mt-2 flex items-center gap-1">
                            <Check size={10} className="text-brand-green" />
                            <span>{confirmedCount} reservas confirmadas</span>
                          </p>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-brand-border shadow-sm flex flex-col justify-between hover:border-amber-500/30 transition-all">
                          <div className="space-y-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-brand-stone">Faturamento Pendente</span>
                            <h4 className="text-xl font-black text-amber-600 leading-none">R$ {totalPending.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h4>
                          </div>
                          <p className="text-[10px] text-brand-stone font-bold mt-2 flex items-center gap-1">
                            <AlertCircle size={10} className="text-amber-500" />
                            <span>{pendingCount} solicitações pendentes</span>
                          </p>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-brand-border shadow-sm flex flex-col justify-between hover:border-rose-500/30 transition-all">
                          <div className="space-y-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-brand-stone">Despesas Totais</span>
                            <h4 className="text-xl font-black text-rose-600 leading-none">R$ {totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h4>
                          </div>
                          <p className="text-[10px] text-brand-stone font-bold mt-2 flex items-center gap-1">
                            <Plus size={10} className="text-rose-500 rotate-45" />
                            <span>{expenses.length} custos cadastrados</span>
                          </p>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-brand-border shadow-sm flex flex-col justify-between hover:border-brand-charcoal/30 transition-all bg-gradient-to-br from-brand-sand/10 to-brand-sand/30">
                          <div className="space-y-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-brand-stone">Lucro Líquido</span>
                            <h4 className={`text-xl font-black leading-none ${netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              R$ {netProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </h4>
                          </div>
                          <p className="text-[10px] font-bold mt-2">
                            {netProfit >= 0 ? (
                              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">Saldo Positivo</span>
                            ) : (
                              <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">Prejuízo</span>
                            )}
                          </p>
                        </div>
                      </div>

                      {/* 2. MONTHLY COMPARATIVE CHART VIEW */}
                      <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm space-y-6">
                        <div>
                          <h4 className="font-bold text-brand-charcoal text-sm">Faturamento vs Despesas Mensal</h4>
                          <p className="text-[11px] text-brand-stone">Comparativo de entradas (receitas confirmadas) e saídas mensais</p>
                        </div>

                        {sortedMonths.length > 0 ? (
                          <div className="space-y-5">
                            {sortedMonths.map((m) => {
                              const revPercentage = (m.revenue / maxVal) * 100;
                              const expPercentage = (m.expenses / maxVal) * 100;

                              return (
                                <div key={m.monthKey} className="grid grid-cols-1 md:grid-cols-12 items-center gap-2 border-b border-brand-sand/35 pb-4 last:border-0 last:pb-0">
                                  <div className="md:col-span-2 text-xs font-bold text-brand-stone">
                                    {m.monthLabel}
                                  </div>
                                  <div className="md:col-span-10 space-y-2">
                                    {/* Revenue Bar */}
                                    <div className="space-y-0.5">
                                      <div className="flex justify-between items-center text-[10px] font-bold text-brand-stone">
                                        <span>Entradas (Reservas)</span>
                                        <span className="text-brand-green">R$ {m.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                      </div>
                                      <div className="w-full bg-brand-sand h-3 rounded-full overflow-hidden">
                                        <div
                                          className="bg-brand-green h-full rounded-full transition-all duration-500"
                                          style={{ width: `${Math.max(revPercentage, 2)}%` }}
                                        ></div>
                                      </div>
                                    </div>

                                    {/* Expenses Bar */}
                                    <div className="space-y-0.5">
                                      <div className="flex justify-between items-center text-[10px] font-bold text-brand-stone">
                                        <span>Saídas (Despesas)</span>
                                        <span className="text-rose-600">R$ {m.expenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                      </div>
                                      <div className="w-full bg-brand-sand h-3 rounded-full overflow-hidden">
                                        <div
                                          className="bg-rose-500 h-full rounded-full transition-all duration-500"
                                          style={{ width: `${Math.max(expPercentage, 2)}%` }}
                                        ></div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-center py-10 text-xs text-brand-stone bg-brand-sand/20 rounded-2xl border border-dashed border-brand-border">
                            Ainda não há dados financeiros suficientes para gerar o gráfico mensal.
                          </div>
                        )}
                      </div>

                      {/* 3. SPLIT COLUMN LAYOUT: REGISTER EXPENSES VS BOOKINGS DIRECTORY */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* LEFT COLUMN: MANAGE EXPENSES */}
                        <div className="space-y-6">
                          <div className="bg-white p-5 rounded-3xl border border-brand-border shadow-sm space-y-4">
                            <div className="border-b border-brand-border pb-3">
                              <h4 className="font-bold text-brand-charcoal text-sm">Cadastrar Despesa / Custo</h4>
                              <p className="text-[11px] text-brand-stone">Insira limpezas, reformas, contas ou serviços terceirizados.</p>
                            </div>

                            <form onSubmit={handleAddExpense} className="space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-[10px] font-extrabold uppercase text-brand-stone">Categoria</label>
                                  <select
                                    value={expenseCat}
                                    onChange={(e) => setExpenseCat(e.target.value)}
                                    className="w-full px-3 py-2 text-xs border border-brand-border rounded-xl bg-white text-brand-charcoal font-semibold"
                                  >
                                    <option value="Limpeza">Limpeza / Faxina</option>
                                    <option value="Manutenção">Manutenção / Jardim</option>
                                    <option value="Energia/Água">Energia / Água / Wi-Fi</option>
                                    <option value="Comissão">Comissão / Publicidade</option>
                                    <option value="Outros">Outros Custos</option>
                                  </select>
                                </div>

                                <div className="space-y-1">
                                  <label className="text-[10px] font-extrabold uppercase text-brand-stone">Data do Custo</label>
                                  <input
                                    type="date"
                                    required
                                    value={expenseDate}
                                    onChange={(e) => setExpenseDate(e.target.value)}
                                    className="w-full px-3 py-1.5 text-xs border border-brand-border rounded-xl bg-white text-brand-charcoal font-semibold"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="sm:col-span-2 space-y-1">
                                  <label className="text-[10px] font-extrabold uppercase text-brand-stone">Descrição</label>
                                  <input
                                    type="text"
                                    required
                                    value={expenseDesc}
                                    onChange={(e) => setExpenseDesc(e.target.value)}
                                    placeholder="Ex: Pagamento faxina Maria"
                                    className="w-full px-3 py-1.5 text-xs border border-brand-border rounded-xl bg-white text-brand-charcoal"
                                  />
                                </div>

                                <div className="space-y-1">
                                  <label className="text-[10px] font-extrabold uppercase text-brand-stone">Valor (R$)</label>
                                  <input
                                    type="number"
                                    required
                                    min="0"
                                    step="0.01"
                                    value={expenseVal}
                                    onChange={(e) => setExpenseVal(e.target.value)}
                                    placeholder="Ex: 150.00"
                                    className="w-full px-3 py-1.5 text-xs border border-brand-border rounded-xl bg-white text-brand-charcoal font-semibold"
                                  />
                                </div>
                              </div>

                              <button
                                type="submit"
                                className="w-full py-2 bg-brand-green hover:bg-brand-green-hover text-white font-extrabold text-xs rounded-xl uppercase tracking-wider transition-colors shadow-sm"
                              >
                                Adicionar Lançamento
                              </button>
                            </form>
                          </div>

                          {/* EXPENSES DIRECTORY TABLE */}
                          <div className="bg-white p-5 rounded-3xl border border-brand-border shadow-sm space-y-4">
                            <div>
                              <h4 className="font-bold text-brand-charcoal text-sm">Histórico de Custos / Saídas</h4>
                              <p className="text-[11px] text-brand-stone">Todos os gastos registrados para {currentProperty.name}</p>
                            </div>

                            <div className="overflow-x-auto">
                              {expenses.length > 0 ? (
                                <table className="w-full text-left text-xs border-collapse">
                                  <thead>
                                    <tr className="border-b border-brand-border text-brand-stone font-bold text-[10px] uppercase">
                                      <th className="py-2">Data</th>
                                      <th className="py-2">Descrição</th>
                                      <th className="py-2">Categoria</th>
                                      <th className="py-2 text-right">Valor</th>
                                      <th className="py-2 text-center">Ação</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {expenses.map((e) => (
                                      <tr key={e.id} className="border-b border-brand-sand/40 hover:bg-brand-sand/10 transition-colors">
                                        <td className="py-2 font-mono text-[10px] text-brand-stone">
                                          {e.date ? e.date.split('-').reverse().join('/') : '-'}
                                        </td>
                                        <td className="py-2 font-bold text-brand-charcoal">{e.description}</td>
                                        <td className="py-2">
                                          <span className="bg-brand-sand text-brand-charcoal text-[9px] px-2 py-0.5 rounded-full font-bold">
                                            {e.category}
                                          </span>
                                        </td>
                                        <td className="py-2 text-right font-bold text-rose-600">
                                          R$ {e.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="py-2 text-center">
                                          <button
                                            onClick={() => {
                                              if (deletingExpenseId === e.id) {
                                                handleDeleteExpense(e.id);
                                                setDeletingExpenseId(null);
                                              } else {
                                                setDeletingExpenseId(e.id);
                                                setTimeout(() => setDeletingExpenseId(current => current === e.id ? null : current), 4000);
                                              }
                                            }}
                                            className="p-1 text-brand-stone hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                                            title="Excluir despesa"
                                          >
                                            {deletingExpenseId === e.id ? (
                                              <span className="text-[10px] bg-rose-600 text-white font-black px-1.5 py-0.5 rounded animate-pulse">Confirmar?</span>
                                            ) : (
                                              <Trash2 size={12} />
                                            )}
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              ) : (
                                <div className="text-center py-8 text-xs text-brand-stone italic bg-brand-sand/10 rounded-xl">
                                  Nenhuma despesa registrada para este imóvel.
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* RIGHT COLUMN: BOOKINGS DIRECTORY FOR QUICK VIEW */}
                        <div className="space-y-6">
                          <div className="bg-white p-5 rounded-3xl border border-brand-border shadow-sm space-y-4">
                            <div>
                              <h4 className="font-bold text-brand-charcoal text-sm">Resumo Financeiro de Reservas</h4>
                              <p className="text-[11px] text-brand-stone">Lista de reservas cadastradas e seus respectivos status financeiros</p>
                            </div>

                            <div className="space-y-3 overflow-y-auto max-h-[500px]">
                              {bookings.length > 0 ? (
                                bookings.sort((a,b) => b.startDate.localeCompare(a.startDate)).map((b) => {
                                  const formattedStartDate = b.startDate.split('-').reverse().join('/');
                                  const formattedEndDate = b.endDate.split('-').reverse().join('/');

                                  return (
                                    <div key={b.id} className="p-3.5 border border-brand-border rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:shadow-sm transition-all bg-white">
                                      <div className="space-y-1 text-left">
                                        <div className="flex items-center gap-2">
                                          <span className="font-bold text-brand-charcoal text-xs">{b.clientName}</span>
                                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                                            b.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' :
                                            b.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                                            'bg-rose-100 text-rose-800'
                                          }`}>
                                            {b.status === 'confirmed' ? 'Confirmada' : b.status === 'pending' ? 'Pendente' : 'Cancelada'}
                                          </span>
                                        </div>
                                        <p className="text-[10px] text-brand-stone font-semibold">
                                          {formattedStartDate} até {formattedEndDate}
                                        </p>
                                        {b.clientPhone && (
                                          <p className="text-[9px] text-brand-stone font-mono">{b.clientPhone}</p>
                                        )}
                                      </div>

                                      <div className="flex sm:flex-col items-end gap-2 justify-between w-full sm:w-auto shrink-0">
                                        <span className={`text-sm font-black ${b.status === 'confirmed' ? 'text-brand-green' : b.status === 'pending' ? 'text-amber-600' : 'text-brand-stone line-through'}`}>
                                          R$ {b.totalPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                        </span>

                                        {b.clientPhone && (
                                          <a
                                            href={`https://wa.me/55${b.clientPhone.replace(/\D/g, '')}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-lg border border-emerald-100 inline-flex items-center gap-1 shrink-0 uppercase tracking-wider"
                                          >
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#25D366]"></span>
                                            <span>WhatsApp</span>
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })
                              ) : (
                                <div className="text-center py-10 text-xs text-brand-stone italic bg-brand-sand/10 rounded-xl">
                                  Nenhuma reserva registrada para este imóvel ainda.
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB: GENERAL SITE SETTINGS CUSTOMIZATION */}
            {activeTab === 'settings' && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h3 className="text-lg font-bold text-brand-charcoal">Configurações Gerais do Site</h3>
                  <p className="text-xs text-brand-stone">Personalize a identidade visual, o banner principal e a segurança do seu painel administrativo.</p>
                </div>

                <form onSubmit={handleSaveAllSettings} className="space-y-6">
                  {/* BRAND & LOGO SECTION */}
                  <div className="p-5 bg-brand-sand/30 rounded-2xl border border-brand-border space-y-4">
                    <div className="flex items-center gap-2 text-brand-charcoal">
                      <Home size={16} className="text-brand-green" />
                      <h4 className="text-xs font-extrabold uppercase tracking-wider">Identidade e Nome Comercial</h4>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Nome Comercial do Topo</label>
                      <input
                        type="text"
                        required
                        value={tempGlobalTitle}
                        onChange={(e) => setTempGlobalTitle(e.target.value)}
                        placeholder="Ex: Minhas Chácaras Premium"
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal font-semibold"
                      />
                      <span className="text-[10px] text-brand-stone block mt-0.5">Nome exibido no canto superior esquerdo de todas as telas.</span>
                    </div>
                  </div>

                  {/* HERO HEADER CUSTOMIZATION */}
                  <div className="p-5 bg-brand-sand/30 rounded-2xl border border-brand-border space-y-4">
                    <div className="flex items-center gap-2 text-brand-charcoal">
                      <Eye size={16} className="text-brand-green" />
                      <h4 className="text-xs font-extrabold uppercase tracking-wider">Banner Principal (Cabeçalho do Site)</h4>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Texto de Tag do Topo</label>
                      <input
                        type="text"
                        required
                        value={tempHeroBadge}
                        onChange={(e) => setTempHeroBadge(e.target.value)}
                        placeholder="Ex: Reservas de Temporada e Fins de Semana"
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Título Principal do Banner</label>
                      <input
                        type="text"
                        required
                        value={tempHeroTitle}
                        onChange={(e) => setTempHeroTitle(e.target.value)}
                        placeholder="Ex: Encontre o Refúgio Perfeito para o seu Descanso"
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-brand-stone font-bold block">Descrição Detalhada do Banner</label>
                      <textarea
                        rows={3}
                        required
                        value={tempHeroDescription}
                        onChange={(e) => setTempHeroDescription(e.target.value)}
                        placeholder="Ex: Chácaras exclusivas com infraestrutura completa..."
                        className="w-full px-3 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal resize-none"
                      />
                    </div>

                    <div className="space-y-3">
                      <label className="text-xs text-brand-stone font-bold block">Imagem de Fundo do Banner</label>
                      
                      {/* Current Image Preview & Upload Container */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-1">
                          <div className="relative rounded-2xl overflow-hidden border border-brand-border aspect-video md:aspect-square bg-brand-sand flex items-center justify-center">
                            {tempHeroBackground ? (
                              <>
                                <img
                                  src={tempHeroBackground}
                                  alt="Preview Fundo"
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                                {isUploadingBackground && (
                                  <div className="absolute inset-0 bg-brand-charcoal/60 backdrop-blur-xs flex items-center justify-center text-white">
                                    <RefreshCw className="animate-spin text-white" size={24} />
                                  </div>
                                )}
                              </>
                            ) : (
                              <div className="text-center p-4">
                                <Upload size={24} className="text-brand-stone mx-auto mb-2" />
                                <span className="text-[10px] text-brand-stone font-semibold">Sem Imagem</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="md:col-span-2 space-y-3 flex flex-col justify-center">
                          {/* Paste URL */}
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-brand-stone">Colar URL da Imagem</span>
                            <input
                              type="text"
                              value={tempHeroBackground}
                              onChange={(e) => setTempHeroBackground(e.target.value)}
                              placeholder="https://exemplo.com/imagem.jpg"
                              className="w-full px-3 py-2 text-xs border border-brand-border rounded-xl focus:outline-none bg-white text-brand-charcoal"
                            />
                          </div>

                          {/* Or Upload */}
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-brand-stone">Ou Enviar Novo Arquivo</span>
                            <label className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-brand-sand border border-dashed border-brand-border rounded-xl cursor-pointer text-xs font-bold text-brand-charcoal transition-colors">
                              <Upload size={14} className="text-brand-green" />
                              <span>{isUploadingBackground ? 'Enviando imagem...' : 'Selecionar Foto do Computador'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleHeroBackgroundUpload}
                                className="hidden"
                                disabled={isUploadingBackground}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECURITY & PASSCODE */}
                  <div className="p-5 bg-brand-sand/30 rounded-2xl border border-brand-border space-y-4">
                    <div className="flex items-center gap-2 text-brand-charcoal">
                      <Lock size={16} className="text-brand-green" />
                      <h4 className="text-xs font-extrabold uppercase tracking-wider">Segurança e Senha de Acesso</h4>
                    </div>

                    <div className="space-y-1 max-w-md">
                      <label className="text-xs text-brand-stone font-bold block">Senha de Acesso do Proprietário</label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={tempAdminPassword}
                          onChange={(e) => setTempAdminPassword(e.target.value)}
                          placeholder="Digite a nova senha para acessar o painel"
                          className="w-full pl-3 pr-10 py-2 text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green/20 focus:border-brand-green bg-white text-brand-charcoal font-semibold tracking-wider"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-2 text-xs font-bold text-brand-stone hover:text-brand-charcoal"
                        >
                          {showPassword ? 'Ocultar' : 'Mostrar'}
                        </button>
                      </div>
                      <span className="text-[10px] text-brand-stone block mt-0.5">Use esta senha para entrar neste painel de controle administrativo.</span>
                    </div>
                  </div>

                  {/* SAVE BUTTONS */}
                  <div className="pt-4 border-t border-brand-border flex justify-end gap-3">
                    <button
                      type="submit"
                      disabled={isUploadingBackground}
                      className="px-6 py-3 bg-brand-green hover:bg-brand-green-hover text-white rounded-2xl text-xs font-extrabold uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Save size={14} />
                      <span>Salvar Todas as Configurações</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

          </div>
        </div>

      </div>

      {/* BOOKING DETAIL MODAL overlay popup */}
      {selectedBookingDetail && (
        <div className="fixed inset-0 bg-brand-charcoal/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-[2rem] border border-brand-border shadow-2xl max-w-lg w-full overflow-hidden animate-scale-up">
            {/* Modal Header */}
            <div className="p-6 bg-brand-sand border-b border-brand-border flex items-center justify-between">
              <div>
                <h4 className="text-base font-extrabold text-brand-charcoal">Ficha de Reserva Completa</h4>
                <p className="text-[10px] text-brand-stone font-bold uppercase tracking-wider mt-0.5">Easy Booking System</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBookingDetail(null)}
                className="p-1.5 text-brand-stone hover:text-brand-charcoal hover:bg-brand-sand-hover rounded-xl transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              
              {/* Status Alert */}
              <div className={`p-4 rounded-2xl flex items-center justify-between gap-3 ${
                selectedBookingDetail.status === 'confirmed' ? 'bg-brand-sand text-brand-green border border-brand-green/10' :
                selectedBookingDetail.status === 'cancelled' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                'bg-amber-50 text-amber-800 border border-amber-200'
              }`}>
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${
                    selectedBookingDetail.status === 'confirmed' ? 'bg-brand-green animate-pulse' :
                    selectedBookingDetail.status === 'cancelled' ? 'bg-rose-600' :
                    'bg-amber-500 animate-bounce'
                  }`} />
                  <span className="text-xs font-black uppercase tracking-wider">
                    Reserva {
                      selectedBookingDetail.status === 'confirmed' ? 'Confirmada' :
                      selectedBookingDetail.status === 'cancelled' ? 'Cancelada' :
                      'Pendente de Aprovação'
                    }
                  </span>
                </div>
                <span className="text-sm font-black">
                  R$ {selectedBookingDetail.totalPrice}
                </span>
              </div>

              {/* Guest Core Details */}
              <div className="space-y-3.5 bg-brand-sand/30 p-4 rounded-2xl border border-brand-border/60">
                <h5 className="text-[10px] font-black uppercase text-brand-stone tracking-wider">Identificação do Cliente</h5>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-stone font-semibold">Nome Completo</span>
                    <p className="font-bold text-brand-charcoal text-sm">{selectedBookingDetail.clientName}</p>
                  </div>
                  
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-stone font-semibold">WhatsApp / Telefone</span>
                    <div className="flex items-center gap-1.5">
                      <p className="font-mono font-bold text-brand-charcoal">{selectedBookingDetail.clientPhone}</p>
                      <a
                        href={`https://wa.me/55${selectedBookingDetail.clientPhone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-colors border border-emerald-100"
                        title="Chamar no WhatsApp"
                      >
                        <MessageSquare size={12} />
                      </a>
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-stone font-semibold">Data de Nascimento</span>
                    <p className="font-medium text-brand-charcoal">
                      {selectedBookingDetail.clientBirthDate ? new Date(selectedBookingDetail.clientBirthDate + 'T00:00:00').toLocaleDateString('pt-BR') : 'Não fornecida'}
                    </p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-stone font-semibold">CPF</span>
                    <p className="font-mono font-medium text-brand-charcoal">{selectedBookingDetail.clientCpf || 'Não fornecido'}</p>
                  </div>

                  <div className="col-span-1 sm:col-span-2 space-y-0.5">
                    <span className="text-[10px] text-brand-stone font-semibold">E-mail</span>
                    <p className="font-medium text-brand-charcoal break-all">{selectedBookingDetail.clientEmail || 'Não fornecido'}</p>
                  </div>
                </div>
              </div>

              {/* Address and Stay Details */}
              <div className="space-y-3.5 bg-brand-sand/30 p-4 rounded-2xl border border-brand-border/60">
                <h5 className="text-[10px] font-black uppercase text-brand-stone tracking-wider">Endereço e Hospedagem</h5>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="col-span-1 sm:col-span-2 space-y-0.5">
                    <span className="text-[10px] text-brand-stone font-semibold">Endereço de Origem</span>
                    <p className="font-medium text-brand-charcoal">{selectedBookingDetail.clientAddress || 'Não fornecido'}</p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-stone font-semibold">Cidade</span>
                    <p className="font-medium text-brand-charcoal">{selectedBookingDetail.clientCity || 'Não fornecida'}</p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-stone font-semibold">Estado</span>
                    <p className="font-medium text-brand-charcoal uppercase">{selectedBookingDetail.clientState || 'Não fornecido'}</p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-stone font-semibold">Período de Estadia</span>
                    <p className="font-bold text-brand-charcoal">
                      {new Date(selectedBookingDetail.startDate + 'T00:00:00').toLocaleDateString('pt-BR')} até {new Date(selectedBookingDetail.endDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                    </p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-stone font-semibold">Criado Em</span>
                    <p className="font-medium text-brand-stone">
                      {new Date(selectedBookingDetail.createdAt).toLocaleDateString('pt-BR')} às {new Date(selectedBookingDetail.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              </div>

              {/* WhatsApp Check-In & Rules Template Quick Sender */}
              <div className="space-y-3 bg-emerald-50/40 p-4 rounded-2xl border border-emerald-100">
                <div className="flex items-center gap-1.5 text-emerald-800">
                  <MessageSquare size={16} className="text-emerald-600 shrink-0" />
                  <h5 className="text-xs font-black uppercase tracking-wider">Enviar Instruções via WhatsApp</h5>
                </div>
                <p className="text-[11px] text-emerald-700 leading-normal">
                  Envie automaticamente as instruções de check-in e regras da casa cadastradas para o celular deste cliente.
                </p>
                <a
                  href={getWhatsAppTemplateUrl(selectedBookingDetail)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer text-center"
                >
                  <MessageSquare size={14} />
                  <span>Enviar Ficha por WhatsApp</span>
                </a>
              </div>

            </div>

            {/* Modal Actions */}
            <div className="p-6 bg-brand-sand border-t border-brand-border flex gap-3">
              {selectedBookingDetail.status !== 'confirmed' && (
                <button
                  type="button"
                  onClick={() => handleUpdateBookingStatus(selectedBookingDetail.id, 'confirmed')}
                  className="flex-1 py-3 bg-brand-green hover:bg-brand-green-hover text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check size={14} />
                  <span>Aprovar Reserva</span>
                </button>
              )}
              {selectedBookingDetail.status !== 'cancelled' && (
                <button
                  type="button"
                  onClick={() => handleUpdateBookingStatus(selectedBookingDetail.id, 'cancelled')}
                  className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <X size={14} />
                  <span>Cancelar Reserva</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* QR CODE EXPANDED MODAL */}
      {showQrModal && qrCodeUrl && (
        <div className="fixed inset-0 bg-brand-charcoal/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-[2rem] border border-brand-border shadow-2xl max-w-sm w-full overflow-hidden animate-scale-up">
            {/* Modal Header */}
            <div className="p-6 bg-brand-sand border-b border-brand-border flex items-center justify-between">
              <div>
                <h4 className="text-base font-extrabold text-brand-charcoal">QR Code do Cliente</h4>
                <p className="text-[10px] text-brand-stone font-bold uppercase tracking-wider mt-0.5">{currentProperty.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1.5 text-brand-stone hover:text-brand-charcoal hover:bg-brand-sand-hover rounded-xl transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-8 flex flex-col items-center justify-center space-y-6">
              <div className="p-4 bg-white border border-brand-border rounded-3xl shadow-md flex items-center justify-center">
                <img src={qrCodeUrl} alt="QR Code Grande" className="w-64 h-64 object-contain" />
              </div>
              
              <p className="text-xs text-brand-stone text-center leading-normal max-w-xs">
                Aponte a câmera do celular para escanear e acessar o link direto da chácara <strong>{currentProperty.name}</strong>.
              </p>

              <div className="w-full flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowQrModal(false)}
                  className="flex-1 py-3 bg-brand-sand hover:bg-brand-sand-hover text-brand-charcoal font-bold text-xs rounded-xl border border-brand-border transition-colors cursor-pointer"
                >
                  Fechar
                </button>
                <a
                  href={qrCodeUrl}
                  download={`qrcode-${currentProperty.id}.png`}
                  className="flex-1 py-3 bg-brand-green hover:bg-brand-green-hover text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer text-center"
                >
                  <Download size={14} />
                  <span>Baixar Imagem</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSaveSuccess && (
        <div className="fixed bottom-6 right-6 z-50 bg-brand-green text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-brand-green/20 flex items-center gap-3 animate-bounce font-bold text-sm">
          <Check size={18} className="bg-white text-brand-green rounded-full p-0.5 shrink-0" />
          <span>Alterações salvas com sucesso!</span>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl border flex items-center gap-3 animate-fade-in font-bold text-sm ${
          toast.type === 'error'
            ? 'bg-rose-600 border-rose-600/20 text-white'
            : toast.type === 'info'
            ? 'bg-amber-600 border-amber-600/20 text-white'
            : 'bg-emerald-600 border-emerald-600/20 text-white'
        }`}>
          {toast.type === 'error' ? (
            <AlertCircle size={18} className="bg-white text-rose-600 rounded-full p-0.5 shrink-0" />
          ) : toast.type === 'info' ? (
            <AlertCircle size={18} className="bg-white text-amber-600 rounded-full p-0.5 shrink-0" />
          ) : (
            <Check size={18} className="bg-white text-emerald-600 rounded-full p-0.5 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

    </div>
  );
}
