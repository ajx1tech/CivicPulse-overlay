# Wiring up the officials dashboard

## 1. Install the new frontend dependency
```bash
npm install firebase
```
(`@react-google-maps/api` and `recharts` should already be installed from the citizen page and are reused here.)

## 2. Firebase Console setup
- **Authentication → Sign-in method → enable Google.**
- **Authentication → Settings → Authorized domains** — add your Cloud Run/Firebase Hosting domain once deployed (localhost is allowed by default).
- Grab your web app's config from **Project settings → General → Your apps** for the env vars below.

## 3. Frontend environment variables
Add to `.env.local` (alongside the ones from the citizen page):
```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

## 4. Backend: install and configure firebase-admin
Already added to `requirements.txt`. On Cloud Run, `initialize_app()` in `app/auth.py` picks up credentials automatically from the attached service account — no extra config. Locally, run `gcloud auth application-default login` as before.

## 5. Deploy the new Firestore index
The dashboard's ward+category+status combined filter needs the 4-field composite index added to `firestore.indexes.json`:
```bash
firebase deploy --only firestore:indexes
```

## Notes on scope
- **Any signed-in Google account counts as "an official"** right now — there's no role check against the `officials/{uid}` collection from the schema design. If you want to restrict sign-in to your municipality's email domain, the one-line version is checking `user.email?.endsWith('@yourcity.gov.in')` right after sign-in in `useAuth.ts` and signing them back out if it doesn't match. Not built now to keep scope tight — add it if you have spare time before the demo.
- **Chart aggregation happens client-side** over whatever the current filter pulls from Firestore (capped at 500 reports). Fine at hackathon scale; if report volume grows, that aggregation should move to the `daily_category_counts` materialized view in BigQuery instead.
- If a filter combination throws a **"query requires an index"** error in the browser console, Firestore's error message includes a direct link to create exactly that index — click it rather than hand-editing `firestore.indexes.json` under time pressure.
