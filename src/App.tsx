import React, { useState, useEffect } from 'react';
import { Home, Calendar, Star, Users, MapPin, Settings, Link, Copy, Check, Waves, ShieldAlert, Heart, Trees } from 'lucide-react';
import { Property } from './types';
import AdminPanel from './components/AdminPanel';
import ClientPropertyView from './components/ClientPropertyView';
import { api } from './lib/api';

export default function App() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [globalTitle, setGlobalTitle] = useState('EASY BOOKING');
  const [settings, setSettings] = useState<any>({
    globalTitle: 'EASY BOOKING',
    heroBackground: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1600',
    heroBadge: 'Reservas de Temporada e Fins de Semana',
    heroTitle: 'Encontre o Refúgio Perfeito para o seu Descanso',
    heroDescription: 'Chácaras exclusivas com infraestrutura completa, piscinas aquecidas, áreas gourmets de alto padrão, salão de jogos e total privacidade. Reserve direto com o proprietário.',
    adminPassword: 'admin123'
  });
  
  // Custom Hash Router State
  const [currentHash, setCurrentHash] = useState(window.location.hash || '#/');
  const [selectedAdminPropertyId, setSelectedAdminPropertyId] = useState<string | null>(null);
  const [copiedPropertyId, setCopiedPropertyId] = useState<string | null>(null);

  const getHeaderBrandName = () => {
    if (properties.length === 0) return 'EASY BOOKING';
    if (properties.length === 1) {
      return properties[0].name || 'EASY BOOKING';
    }
    return globalTitle;
  };

  // Fetch settings directly from Firebase
  const fetchSettings = async () => {
    try {
      const data = await api.getSettings();
      setSettings({
        globalTitle: data.globalTitle || 'EASY BOOKING',
        heroBackground: data.heroBackground || 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1600',
        heroBadge: data.heroBadge || 'Reservas de Temporada e Fins de Semana',
        heroTitle: data.heroTitle || 'Encontre o Refúgio Perfeito para o seu Descanso',
        heroDescription: data.heroDescription || 'Chácaras exclusivas com infraestrutura completa, piscinas aquecidas, áreas gourmets de alto padrão, salão de jogos e total privacidade. Reserve direto com o proprietário.',
        adminPassword: data.adminPassword || 'admin123'
      });
      setGlobalTitle(data.globalTitle || 'EASY BOOKING');
    } catch (err) {
      console.error('Error fetching settings:', err);
    }
  };

  // Fetch properties directly from Firebase
  const fetchProperties = async () => {
    try {
      const data = await api.getProperties();
      setProperties(data);
      
      // Select first property as default for Admin Panel if not selected
      if (data.length > 0 && !selectedAdminPropertyId) {
        setSelectedAdminPropertyId(data[0].id);
      }
      setError(null);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Não foi possível carregar as propriedades do Firebase.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
    fetchSettings();

    // Listen to hash changes for our light-weight routing
    const handleHashChange = () => {
      setCurrentHash(window.location.hash || '#/');
      window.scrollTo(0, 0); // scroll to top on navigate
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  // Copy reservation link helper for landing page
  const handleCopyLink = (slug: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const link = `${window.location.origin}/#/imovel/${slug}`;
    navigator.clipboard.writeText(link);
    setCopiedPropertyId(slug);
    setTimeout(() => setCopiedPropertyId(null), 2000);
  };

  // --- ROUTING DISPATCHER ---
  const renderContent = () => {
    if (loading) {
      return (
        <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 border-4 border-brand-green border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-brand-stone animate-pulse">Carregando informações das chácaras...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="max-w-md mx-auto my-16 text-center space-y-4 p-6 bg-rose-50 rounded-3xl border border-rose-100">
          <ShieldAlert className="mx-auto text-rose-500" size={48} />
          <h2 className="text-xl font-bold text-brand-charcoal">Falha na Conexão</h2>
          <p className="text-sm text-brand-stone">{error}</p>
          <button
            onClick={fetchProperties}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-bold shadow transition-colors"
          >
            Tentar Novamente
          </button>
        </div>
      );
    }

    // 1. ADMIN PANEL ROUTE: #/admin
    if (currentHash.startsWith('#/admin')) {
      return (
        <AdminPanel
          properties={properties}
          onRefreshData={fetchProperties}
          selectedPropertyId={selectedAdminPropertyId}
          onSelectProperty={setSelectedAdminPropertyId}
          globalTitle={globalTitle}
          onRefreshSettings={fetchSettings}
          settings={settings}
        />
      );
    }

    // 2. CLIENT INDIVIDUAL PROPERTY VIEW ROUTE: #/imovel/:slug
    if (currentHash.startsWith('#/imovel/')) {
      const slug = currentHash.replace('#/imovel/', '');
      const matchedProperty = properties.find((p) => p.id === slug);

      if (!matchedProperty) {
        return (
          <div className="max-w-md mx-auto my-16 text-center space-y-4">
            <ShieldAlert className="mx-auto text-amber-500" size={48} />
            <h2 className="text-xl font-bold text-brand-charcoal">Chácara Não Encontrada</h2>
            <p className="text-sm text-brand-stone">O endereço selecionado pode ter sido removido ou digitado incorretamente.</p>
            <a
              href="#"
              className="inline-block px-5 py-2.5 bg-brand-green text-white rounded-xl text-sm font-bold shadow hover:bg-brand-green-hover transition-colors"
            >
              Voltar ao Início
            </a>
          </div>
        );
      }

      return (
        <ClientPropertyView
          property={matchedProperty}
          onRefreshData={fetchProperties}
        />
      );
    }

    // 3. LANDING SHOWCASE PAGE: #/ (or any fallback)
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 space-y-16">
        {/* Hero Section */}
        <div className="relative rounded-[2.5rem] overflow-hidden bg-brand-charcoal text-white py-16 px-6 sm:px-12 text-center space-y-6 shadow-2xl">
          {/* Nature decorative background */}
          <div 
            className="absolute inset-0 bg-cover bg-center opacity-25" 
            style={{ backgroundImage: `url(${settings.heroBackground || 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1600'})` }} 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-charcoal via-brand-charcoal/85 to-transparent" />
          
          <div className="relative max-w-2xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur rounded-full text-xs font-bold text-brand-tan">
              <Trees size={14} />
              <span>{settings.heroBadge || 'Reservas de Temporada e Fins de Semana'}</span>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight leading-none text-white whitespace-pre-wrap">
              {settings.heroTitle || 'Encontre o Refúgio Perfeito para o seu Descanso'}
            </h2>
            <p className="text-sm sm:text-base text-brand-sand font-medium whitespace-pre-wrap">
              {settings.heroDescription || 'Chácaras exclusivas com infraestrutura completa, piscinas aquecidas, áreas gourmets de alto padrão, salão de jogos e total privacidade. Reserve direto com o proprietário.'}
            </p>
          </div>
        </div>

        {/* Properties Showcase Section */}
        {(() => {
          const activeProperties = properties.filter((p) => p.isActive !== false);
          return (
            <div className="space-y-8">
              <div className={activeProperties.length === 1 ? "text-center space-y-1" : ""}>
                <h3 className="text-2xl font-black text-brand-charcoal tracking-tight">
                  {activeProperties.length <= 1 ? 'Nossa Chácara Disponível' : 'Nossas Chácaras Disponíveis'}
                </h3>
                <p className="text-sm text-brand-stone mt-1">
                  {activeProperties.length <= 1
                    ? 'Simule datas, valores e envie sua solicitação de reserva para o nosso imóvel'
                    : 'Selecione o imóvel ideal para simular datas, valores e enviar sua solicitação de reserva'}
                </p>
              </div>

              <div className={activeProperties.length === 1 ? "max-w-2xl mx-auto w-full" : "grid grid-cols-1 md:grid-cols-2 gap-8"}>
                {activeProperties.map((prop) => {
                  const avgRating = prop.reviews && prop.reviews.length > 0
                    ? (prop.reviews.reduce((sum, r) => sum + r.rating, 0) / prop.reviews.length).toFixed(1)
                    : '5.0';

                  return (
                    <div
                      key={prop.id}
                      className="group bg-white rounded-[2rem] border border-brand-border overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col hover:-translate-y-1"
                    >
                      {/* Photo & Badge Overlays */}
                      <div className="relative aspect-video w-full overflow-hidden bg-brand-sand">
                        <img
                          src={prop.images[0] || 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800'}
                          alt={prop.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-brand-charcoal/60 via-transparent to-transparent" />
                        
                        {/* Float Rating */}
                        <div className="absolute top-4 left-4 bg-white/95 backdrop-blur px-3 py-1.5 rounded-2xl shadow-sm text-xs font-black text-brand-tan flex items-center gap-1">
                          <Star size={14} fill="currentColor" />
                          <span>{avgRating}</span>
                        </div>

                        {/* Float Price Tag */}
                        <div className="absolute bottom-4 right-4 bg-brand-charcoal/85 backdrop-blur-md text-white px-3.5 py-2 rounded-2xl shadow font-extrabold text-sm flex flex-col items-end gap-0.5">
                          <div className="flex items-center gap-0.5">
                            <span className="text-[10px] text-brand-green mr-1 uppercase font-black">A partir de</span>
                            <span>R$ {prop.dailyRate}</span>
                            <span className="text-brand-sand text-xs font-normal">/dia</span>
                          </div>
                          {prop.cleaningFee && prop.cleaningFee > 0 ? (
                            <span className="text-[9px] text-brand-tan font-extrabold uppercase tracking-wide">
                              + R$ {prop.cleaningFee} Limpeza
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {/* Property Info Content */}
                      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <h4 className="text-xl font-bold text-brand-charcoal">{prop.name}</h4>
                            <span className="text-xs text-brand-stone font-semibold flex items-center gap-1">
                              <Users size={14} />
                              <span>Acomoda até {prop.maxGuests}</span>
                            </span>
                          </div>
                          
                          <p className="text-xs text-brand-stone flex items-center gap-1 font-medium">
                            <MapPin size={13} className="text-brand-tan shrink-0" />
                            <span className="truncate">{prop.location}</span>
                          </p>

                          <p className="text-xs text-brand-stone/90 line-clamp-2 leading-relaxed pt-2">
                            {prop.description}
                          </p>
                        </div>

                        {/* Amenities small tags */}
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {prop.amenities && prop.amenities.slice(0, 4).map((tag, idx) => (
                            <span key={idx} className="bg-brand-sand/60 text-brand-charcoal/80 px-2.5 py-1 rounded-lg text-[10px] font-bold border border-brand-border">
                              {tag}
                            </span>
                          ))}
                          {prop.amenities && prop.amenities.length > 4 && (
                            <span className="bg-brand-sand/60 text-brand-stone px-2 py-0.5 rounded-lg text-[9px] font-bold border border-brand-border">
                              + {prop.amenities.length - 4} comodidades
                            </span>
                          )}
                        </div>

                        {/* CTA Actions */}
                        <div className="pt-4 border-t border-brand-border/40 flex items-center gap-3">
                          <a
                            href={`#/imovel/${prop.id}`}
                            className="flex-1 text-center py-3 bg-brand-green hover:bg-brand-green-hover text-white font-extrabold text-xs rounded-2xl transition-all shadow-sm active:scale-95"
                          >
                            Ver Chácara & Reservar
                          </a>
                          
                          <button
                            onClick={(e) => handleCopyLink(prop.id, e)}
                            className="p-3 bg-brand-sand hover:bg-brand-sand/80 text-brand-charcoal rounded-2xl border border-brand-border transition-colors flex items-center justify-center relative shadow-sm"
                            title="Copiar Link de Reserva"
                          >
                            {copiedPropertyId === prop.id ? (
                              <Check size={16} className="text-brand-green animate-scale-up" />
                            ) : (
                              <Copy size={16} />
                            )}
                            {copiedPropertyId === prop.id && (
                              <span className="absolute -top-8 bg-brand-charcoal text-white text-[9px] font-bold px-2 py-1 rounded-md shadow-lg font-sans">
                                Copiado!
                              </span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-charcoal flex flex-col font-sans selection:bg-brand-green/20 selection:text-brand-green-hover">
      {/* Top Main Navigation Header */}
      <header className="bg-white/95 backdrop-blur sticky top-0 z-40 border-b border-brand-border shadow-sm px-4">
        <div className="max-w-7xl mx-auto h-16 flex items-center justify-between">
          {/* Logo */}
          <a href="#" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow shadow-brand-green/20 border border-brand-border flex items-center justify-center bg-brand-green">
              <img 
                src="https://i.ibb.co/d4r3j0rc/icone.png" 
                alt="EASY BOOKING" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h1 className="font-extrabold text-sm sm:text-base text-brand-charcoal leading-none uppercase">{getHeaderBrandName()}</h1>
              <span className="text-[10px] text-brand-stone font-bold uppercase tracking-wider block mt-0.5">EASY BOOKING</span>
            </div>
          </a>

          {/* Controls */}
          <nav className="flex items-center gap-4">
            {currentHash.startsWith('#/admin') && (
              <a
                href="#"
                className="flex items-center gap-1.5 px-3.5 py-2 hover:bg-brand-sand text-brand-stone hover:text-brand-charcoal border border-brand-border rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <Home size={14} />
                <span>Ver Portfólio</span>
              </a>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content Render */}
      <main className="flex-1">
        {renderContent()}
      </main>

      {/* Main Footer */}
      <footer className="bg-brand-green text-brand-sand border-t border-brand-border/20 px-4 py-8 mt-12 text-center text-xs">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center gap-3">
          <span className="text-[11px] text-brand-sand/80 uppercase tracking-widest font-bold">Desenvolvido por</span>
          <a href="https://www.easybyzcreator.com" target="_blank" rel="noopener noreferrer" className="inline-block hover:opacity-80 transition-opacity mt-1">
            <img src="https://i.ibb.co/v4NPRSVj/ebclogo.png" alt="ebclogo" border="0" className="h-24 object-contain brightness-0 invert" />
          </a>
        </div>
      </footer>
    </div>
  );
}
