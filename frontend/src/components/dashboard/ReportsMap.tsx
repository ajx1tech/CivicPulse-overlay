'use client';

import { GoogleMap, MarkerF, useJsApiLoader } from '@react-google-maps/api';
import type { Report, ReportCategory } from '@/lib/useReports';

const CATEGORY_COLOR: Record<ReportCategory, string> = {
  pothole: '#6B7280',
  streetlight: '#F2A900',
  garbage: '#4C7A4C',
  water: '#2E6DA6',
  other: '#1C1E1B',
};

const mapContainerStyle = { width: '100%', height: '420px', borderRadius: '2px' };

const MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#EAEAE4' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6B7280' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#EAEAE4' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#D7DEE3' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
];

const DEFAULT_CENTER = { lat: 17.6599, lng: 75.9064 }; // Sholapur — swap for your demo city

export default function ReportsMap({
  reports,
  onSelect,
}: {
  reports: Report[];
  onSelect?: (report: Report) => void;
}) {
  const { isLoaded } = useJsApiLoader({
    id: 'civicpulse-google-maps',
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
  });

  if (!isLoaded) {
    return (
      <div className="flex h-[420px] items-center justify-center rounded-sm bg-paper text-sm text-ink/40">
        Loading map…
      </div>
    );
  }

  return (
    <GoogleMap
      mapContainerStyle={mapContainerStyle}
      center={DEFAULT_CENTER}
      zoom={12}
      options={{ disableDefaultUI: true, zoomControl: true, styles: MAP_STYLE }}
    >
      {reports.map((report) => (
        <MarkerF
          key={report.id}
          position={{ lat: report.lat, lng: report.lng }}
          onClick={() => onSelect?.(report)}
          icon={{
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: CATEGORY_COLOR[report.category],
            fillOpacity: 0.85,
            strokeColor: '#FFFFFF',
            strokeWeight: 1,
            scale: 5 + report.severity, // bigger dot = higher severity
          }}
        />
      ))}
    </GoogleMap>
  );
}
