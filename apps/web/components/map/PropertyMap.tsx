'use client';
import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

// Fix Leaflet default icon broken in bundlers
function fixLeafletIcon() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });
}

// Approximate centroids for all 47 Kenya counties
const COUNTY_CENTROIDS: Record<string, [number, number]> = {
  Mombasa: [-4.0435, 39.6682],
  Kwale: [-4.1737, 39.4522],
  Kilifi: [-3.5107, 39.9093],
  'Tana River': [-1.4833, 40.0167],
  Lamu: [-2.2686, 40.902],
  'Taita-Taveta': [-3.3167, 38.4833],
  Garissa: [-0.4532, 39.6461],
  Wajir: [1.7471, 40.0573],
  Mandera: [3.9366, 41.867],
  Marsabit: [2.3284, 37.9899],
  Isiolo: [0.3556, 37.582],
  Meru: [0.0467, 37.6498],
  'Tharaka-Nithi': [-0.3, 37.8833],
  Embu: [-0.53, 37.45],
  Kitui: [-1.3667, 38.0167],
  Machakos: [-1.5177, 37.2634],
  Makueni: [-2.2833, 37.8333],
  Nyandarua: [-0.1833, 36.5],
  Nyeri: [-0.4167, 36.95],
  Kirinyaga: [-0.5, 37.2667],
  "Murang'a": [-0.7167, 37.15],
  Kiambu: [-1.031, 36.831],
  Turkana: [3.1133, 35.5975],
  'West Pokot': [1.7558, 35.1194],
  Samburu: [1.2167, 36.9167],
  'Trans-Nzoia': [1.0167, 35.0],
  'Uasin Gishu': [0.5143, 35.2698],
  'Elgeyo-Marakwet': [0.7667, 35.5167],
  Nandi: [0.1833, 35.1],
  Baringo: [0.8333, 36.0833],
  Laikipia: [0.36, 36.78],
  Nakuru: [-0.3031, 36.08],
  Narok: [-1.0833, 35.8667],
  Kajiado: [-1.85, 36.7833],
  Kericho: [-0.3667, 35.2833],
  Bomet: [-0.7833, 35.35],
  Kakamega: [0.2827, 34.7519],
  Vihiga: [0.0833, 34.7167],
  Bungoma: [0.5635, 34.5606],
  Busia: [0.46, 34.1113],
  Siaya: [-0.0617, 34.2886],
  Kisumu: [-0.1022, 34.7617],
  'Homa Bay': [-0.5273, 34.4571],
  Migori: [-1.0634, 34.4731],
  Kisii: [-0.6817, 34.7667],
  Nyamira: [-0.5667, 34.9333],
  Nairobi: [-1.2921, 36.8219],
};

const KENYA_CENTER: [number, number] = [0.0236, 37.9062];

export interface PropertyMapProps {
  latitude?: number | null;
  longitude?: number | null;
  countyName?: string;
  title: string;
}

export default function PropertyMap({ latitude, longitude, countyName, title }: PropertyMapProps) {
  useEffect(() => {
    fixLeafletIcon();
  }, []);

  const hasCoords = latitude != null && longitude != null;
  const center: [number, number] = hasCoords
    ? [latitude, longitude]
    : ((countyName ? COUNTY_CENTROIDS[countyName] : null) ?? KENYA_CENTER);
  const zoom = hasCoords ? 15 : countyName ? 10 : 6;

  return (
    <div className="rounded-xl overflow-hidden" style={{ height: '240px', width: '100%' }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        {hasCoords && (
          <Marker position={[latitude!, longitude!]}>
            <Popup>{title}</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
