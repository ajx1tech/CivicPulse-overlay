'use client';

import { useEffect, useState } from 'react';
import {
  type QueryConstraint,
  type Timestamp,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db } from '@/lib/firebaseClient';

export type ReportCategory = 'pothole' | 'streetlight' | 'garbage' | 'water' | 'other';
export type ReportStatus = 'open' | 'in_progress' | 'resolved';

export type Report = {
  id: string;
  description: string;
  photo_url: string | null;
  lat: number;
  lng: number;
  ward: string;
  category: ReportCategory;
  severity: 1 | 2 | 3 | 4 | 5;
  department: string;
  summary: string;
  evidence: string;
  status: ReportStatus;
  source: 'live' | 'synthetic';
  predicted_resolution_days: number | null;
  created_at: Timestamp;
};

export type ReportFilters = {
  ward?: string;
  category?: string;
  status?: string;
  daysBack?: number;
};

// Firestore's client SDK reads `reports` directly (allowed by
// firestore.rules for public transparency) — no backend round-trip, and
// onSnapshot means the dashboard updates the instant a new report lands.
export function useReports(filters: ReportFilters) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const constraints: QueryConstraint[] = [];

    if (filters.ward) constraints.push(where('ward', '==', filters.ward));
    if (filters.category) constraints.push(where('category', '==', filters.category));
    if (filters.status) constraints.push(where('status', '==', filters.status));
    if (filters.daysBack) {
      const since = new Date(Date.now() - filters.daysBack * 24 * 60 * 60 * 1000);
      constraints.push(where('created_at', '>=', since));
    }
    constraints.push(orderBy('created_at', 'desc'), limit(500));

    const q = query(collection(db, 'reports'), ...constraints);

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setReports(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Report));
        setLoading(false);
        setError(null);
      },
      (err) => {
        // Firestore's "requires an index" error includes a direct console
        // link to create exactly the composite index it needs — worth
        // surfacing verbatim rather than replacing with a generic message.
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [filters.ward, filters.category, filters.status, filters.daysBack]);

  return { reports, loading, error };
}
