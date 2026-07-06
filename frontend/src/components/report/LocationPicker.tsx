'use client';

import { useCallback, useState } from 'react';
import { GoogleMap, Marker, useJsApiLoader } from '@react-google-maps/api';

type LatLng = { lat: number; lng: number };

type LocationPickerProps = {
  value: LatLng | null;
  onChange: (value: LatLng) => void;
  defaultCenter?: LatLng;
};

// Fallback center if geolocation isn't available yet — swap for your city.
const DEFAULT_CENTER: LatLng = { lat: 17.6599, lng: 75.9064 }; // Sholapur

const mapContainerStyle = { width: '100%', height: '220px', borderRadius: '2px' };

// A quiet, desaturated map style so the pin — and the category colors elsewhere
// on the page — stay the loudest thing on screen.
const MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#EAEAE4' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6B7280' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#EAEAE4' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#D7DEE3' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
];

export default function LocationPicker({ value, onChange, defaultCenter = DEFAULT_CENTER }: LocationPickerProps) {
  const { isLoaded } = useJsApiLoader({
    id: 'civicpulse-google-maps',
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
  });
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);

  const handleMapClick = useCallback(
    (event: google.maps.MapMouseEvent) => {
      if (!event.latLng) return;
      onChange({ lat: event.latLng.lat(), lng: event.latLng.lng() });
    },
    [onChange]
  );

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setLocateError("This browser can't find your location. Drop a pin instead.");
      return;
    }
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocateError('Location access was denied. Drop a pin instead.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  if (!isLoaded) {
    return (
      <div className="flex h-[220px] items-center justify-center rounded-sm bg-paper text-sm text-ink/40">
        Loading map…
      </div>
    );
  }

  const center = value ?? defaultCenter;

  return (
    <div>
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={center}
        zoom={value ? 16 : 12}
        onClick={handleMapClick}
        options={{ disableDefaultUI: true, zoomControl: true, styles: MAP_STYLE }}
      >
        {value && <Marker position={value} draggable onDragEnd={handleMapClick} />}
      </GoogleMap>

      <div className="mt-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="font-mono text-[11px] uppercase tracking-wide text-utility underline-offset-2 hover:underline disabled:opacity-50"
        >
          {locating ? 'Locating…' : 'Use my location'}
        </button>
        {value && (
          <span className="font-mono text-[11px] text-ink/50">
            {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
          </span>
        )}
      </div>
      {locateError && <p className="mt-1 text-xs text-ember">{locateError}</p>}
    </div>
  );
}
