export type Ward = { id: string; name: string; centerLat: number; centerLng: number };

// Keep this in sync with the backend's app/wards.py — same IDs, same names.
export const WARDS: Ward[] = [
  { id: 'ward-1', name: 'Railway Lines', centerLat: 17.6785, centerLng: 75.911 },
  { id: 'ward-2', name: 'Market Yard', centerLat: 17.672, centerLng: 75.9005 },
  { id: 'ward-3', name: 'Vijapur Road', centerLat: 17.665, centerLng: 75.92 },
  { id: 'ward-4', name: 'North Sholapur', centerLat: 17.69, centerLng: 75.908 },
  { id: 'ward-5', name: 'Hotgi Road', centerLat: 17.648, centerLng: 75.915 },
  { id: 'ward-6', name: 'Civil Lines', centerLat: 17.66, centerLng: 75.906 },
];
