# Wiring up the citizen report page

Drop the `app/`, `components/`, and `lib/` folders into your Next.js project (App Router), matching the paths as-is.

## 1. Install the one new dependency
```bash
npm install @react-google-maps/api
```

## 2. Environment variables
Add to `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_js_api_key
```
The Maps key needs the "Maps JavaScript API" enabled in your GCP project (separate from the Vertex AI key your backend will use).

## 3. Tailwind config
Merge this into `tailwind.config.js` under `theme.extend`:
```js
colors: {
  concrete: '#EAEAE4', // page background — like poured concrete
  ink: '#1C1E1B',      // primary text
  paper: '#FFFFFF',    // card surfaces
  hazard: '#F2A900',   // the one accent — traffic/caution amber, used only for the CTA
  slate: '#6B7280',    // category mark: roads / potholes
  moss: '#4C7A4C',     // category mark: waste
  utility: '#2E6DA6',  // category mark: water
  ember: '#C1392B',    // category mark: streetlight/electric + high-severity dots
},
fontFamily: {
  display: ['"Barlow Condensed"', 'sans-serif'], // condensed, signage-like — used sparingly for headlines
  body: ['Inter', 'sans-serif'],
  mono: ['"IBM Plex Mono"', 'monospace'], // coordinates, IDs, timestamps
},
keyframes: {
  'stamp-in': {
    '0%': { opacity: '0', transform: 'scale(0.92) rotate(-1.5deg)' },
    '100%': { opacity: '1', transform: 'scale(1) rotate(0deg)' },
  },
},
animation: {
  'stamp-in': 'stamp-in 220ms ease-out',
},
```

## 4. Global styles
Add to the top of `app/globals.css`:
```css
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');

body {
  font-family: 'Inter', sans-serif;
}

@media (prefers-reduced-motion: reduce) {
  .animate-stamp-in {
    animation: none;
  }
}
```

## 5. Swap the fallback map center
`components/report/LocationPicker.tsx` defaults to Sholapur if geolocation fails before the user drops a pin manually. Change `DEFAULT_CENTER` to whatever city you're demoing.

## 6. What the backend needs to return
The page assumes `POST {API_URL}/reports` (multipart: `description`, `photo?`, `lat`, `lng`) responds with:
```json
{
  "id": "abc123...",
  "category": "pothole" | "streetlight" | "garbage" | "water" | "other",
  "severity": 1-5,
  "department": "Roads & Infrastructure",
  "summary": "One-line AI summary of the issue",
  "predictedResolutionDays": 4
}
```
`predictedResolutionDays` is optional — the stamp just omits that line if it's missing, so you can ship the page before the prediction model is wired in.

## Try it without a backend yet
To see the stamp moment before FastAPI exists, temporarily replace the `submitReport` call in `app/report/page.tsx` with a fake resolved promise returning a sample `ReportClassification` object — useful for tuning the design in isolation.
