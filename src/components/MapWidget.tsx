import React, { useState } from 'react';
import { MapPin, Navigation, Map as MapIcon, Compass } from 'lucide-react';
import { MapCoordinates } from '../types';

interface MapWidgetProps {
  coordinates: MapCoordinates;
  address: string;
  propertyName: string;
}

export default function MapWidget({ coordinates, address, propertyName }: MapWidgetProps) {
  const { lat, lng } = coordinates;
  const [mapType, setMapType] = useState<'streets' | 'satellite'>('streets');

  // Generate safe bounding box for OSM embed
  const delta = 0.008;
  const bbox = `${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}`;
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  return (
    <div id="map-widget-container" className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
            <MapPin size={18} />
          </div>
          <div>
            <h4 className="font-semibold text-slate-800 text-sm">Localização da Chácara</h4>
            <p className="text-xs text-slate-500 truncate max-w-[250px] sm:max-w-[400px]">{address}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMapType(mapType === 'streets' ? 'satellite' : 'streets')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors shadow-sm"
          >
            <MapIcon size={13} />
            <span className="hidden sm:inline">{mapType === 'streets' ? 'Satélite (Sim)' : 'Mapa'}</span>
          </button>
        </div>
      </div>

      {/* Map body */}
      <div className="relative h-[250px] w-full bg-slate-100">
        {mapType === 'streets' ? (
          <iframe
            title={`Mapa de ${propertyName}`}
            width="100%"
            height="100%"
            frameBorder="0"
            scrolling="no"
            marginHeight={0}
            marginWidth={0}
            src={embedUrl}
            style={{ border: 0 }}
            className="contrast-105 saturate-95 filter"
          />
        ) : (
          /* Satellite mock preview using gorgeous forest country aesthetic background */
          <div className="w-full h-full relative overflow-hidden bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1000&auto=format&fit=crop')" }}>
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[0.5px]" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-white/95 backdrop-blur-md text-slate-800 p-4 rounded-xl shadow-lg border border-white/20 text-center max-w-[280px]">
                <Compass className="mx-auto mb-2 text-emerald-600 animate-spin" style={{ animationDuration: '8s' }} size={32} />
                <p className="font-medium text-xs leading-relaxed">Visualização de Satélite Simulada</p>
                <p className="text-[10px] text-slate-500 mt-1 leading-snug">Área rural densa e arborizada ao redor das coordenadas: <br /><strong>{lat.toFixed(4)}, {lng.toFixed(4)}</strong></p>
              </div>
            </div>
          </div>
        )}

        {/* Floating coordinates tag */}
        <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-md text-white px-2.5 py-1 text-[10px] font-mono rounded-md flex items-center gap-1.5 shadow-sm">
          <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
          <span>LAT {lat.toFixed(4)} : LNG {lng.toFixed(4)}</span>
        </div>
      </div>

      {/* Action footer */}
      <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-4 flex-wrap">
        <span className="text-[11px] text-slate-500 leading-tight">
          As coordenadas exatas e rota são liberadas após a confirmação do pagamento.
        </span>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-lg transition-colors shadow-sm"
        >
          <Navigation size={13} />
          <span>Ver no Google Maps</span>
        </a>
      </div>
    </div>
  );
}
