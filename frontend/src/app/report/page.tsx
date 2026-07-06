'use client';

import { useState } from 'react';
import LocationPicker from '@/components/report/LocationPicker';
import IssueStamp from '@/components/report/IssueStamp';
import { submitReport, type ReportClassification } from '@/lib/reportApi';

type LatLng = { lat: number; lng: number };

export default function ReportPage() {
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [location, setLocation] = useState<LatLng | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReportClassification | null>(null);

  const handlePhotoChange = (file: File | null) => {
    setPhoto(file);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  };

  const canSubmit = (description.trim().length > 0 || photo) && location !== null;

  const handleSubmit = async () => {
    if (!location) {
      setError("Drop a pin so we know where this is.");
      return;
    }
    if (!description.trim() && !photo) {
      setError("Add a description or a photo so we know what's wrong.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const classification = await submitReport({ description, photo, ...location });
      setResult(classification);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong sending your report. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setDescription('');
    handlePhotoChange(null);
    setLocation(null);
    setResult(null);
    setError(null);
  };

  if (result) {
    return (
      <main className="mx-auto min-h-screen max-w-md bg-concrete px-4 py-10">
        <IssueStamp result={result} onReset={handleReset} />
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-md bg-concrete px-4 py-8">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-widest text-ink/50">CivicPulse · Report</p>
        <h1 className="mt-1 font-display text-4xl font-bold uppercase leading-none text-ink">
          What needs fixing?
        </h1>
      </header>

      <section className="mb-6">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-ink/40">01 · Describe it</p>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Broken streetlight outside the market since Tuesday…"
          rows={4}
          className="w-full rounded-sm border border-ink/20 bg-paper p-3 text-sm text-ink placeholder:text-ink/30 focus:border-hazard focus:outline-none focus:ring-2 focus:ring-hazard/40"
        />
        <PhotoField preview={photoPreview} onChange={handlePhotoChange} />
      </section>

      <section className="mb-6">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-ink/40">02 · Pinpoint it</p>
        <LocationPicker value={location} onChange={setLocation} />
      </section>

      {error && <p className="mb-4 text-sm text-ember">{error}</p>}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!canSubmit || submitting}
        className="w-full rounded-sm bg-hazard py-3 font-display text-lg font-bold uppercase tracking-wide text-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
      >
        {submitting ? 'Reading your report…' : 'Send report'}
      </button>
    </main>
  );
}

function PhotoField({ preview, onChange }: { preview: string | null; onChange: (file: File | null) => void }) {
  return (
    <div className="mt-3">
      {preview ? (
        <div className="relative inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Photo of the issue" className="h-28 w-28 rounded-sm border border-ink/20 object-cover" />
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remove photo"
            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs text-paper"
          >
            ×
          </button>
        </div>
      ) : (
        <label className="flex h-28 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-sm border-2 border-dashed border-ink/25 text-ink/40 hover:border-hazard hover:text-hazard">
          <CameraIcon />
          <span className="font-mono text-[10px] uppercase tracking-wide">Add photo</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => onChange(e.target.files?.[0] ?? null)}
          />
        </label>
      )}
    </div>
  );
}

function CameraIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}
