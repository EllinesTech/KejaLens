'use client';
import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

function fixLeafletIcon() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });
}

interface ClickHandlerProps {
  onPick: (lat: number, lng: number) => void;
}

function ClickHandler({ onPick }: ClickHandlerProps) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export interface LocationPickerProps {
  onLocationChange: (lat: number, lng: number) => void;
  initialLat?: number;
  initialLng?: number;
}

// Kenya centre
const KENYA_CENTER: [number, number] = [1.286389, 36.817223];

export default function LocationPicker({
  onLocationChange,
  initialLat,
  initialLng,
}: LocationPickerProps) {
  const [markerPos, setMarkerPos] = useState<[number, number] | null>(
    initialLat != null && initialLng != null ? [initialLat, initialLng] : null,
  );

  useEffect(() => {
    fixLeafletIcon();
  }, []);

  function handlePick(lat: number, lng: number) {
    setMarkerPos([lat, lng]);
    onLocationChange(lat, lng);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-xl overflow-hidden cursor-crosshair" style={{ height: '288px', width: '100%' }}>
        <MapContainer
          center={markerPos ?? KENYA_CENTER}
          zoom={6}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          <ClickHandler onPick={handlePick} />
          {markerPos && <Marker position={markerPos} />}
        </MapContainer>
      </div>
      <p className="text-xs text-ink-secondary">
        Click the map to drop a pin at the exact property location.
      </p>
    </div>
  );
}
