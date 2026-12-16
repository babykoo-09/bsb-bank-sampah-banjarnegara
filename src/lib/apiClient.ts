'use client';

import type { VisitBooking } from '../types/bsb';
import {
  mockLookupVisitByTicket,
  mockSubmitVisitBooking,
} from './localMockStore';
import { isSupabaseConfigured } from './supabase';
import {
  sbLookupVisitTicket,
  sbSubmitVisitBooking,
  type PublicVisitLookupResult,
} from './supabaseStore';

export type {
  PublicVisitLookupResult,
  VerifyHousingDepositInput,
} from './supabaseStore';

let inMemoryBearerToken: string | null = null;
let cachedExpressAvailable: boolean | null = null;
let pendingExpressProbe: Promise<boolean> | null = null;

export function setInMemorySessionToken(token: string | null): void {
  inMemoryBearerToken = token && token.trim() ? token.trim() : null;
}

export function getInMemorySessionToken(): string | null {
  return inMemoryBearerToken;
}

export function getInMemoryAuthHeaders(
  extra: Record<string, string> = {},
): Record<string, string> {
  if (!inMemoryBearerToken) {
    return { ...extra };
  }
  return {
    ...extra,
    Authorization: `Bearer ${inMemoryBearerToken}`,
  };
}

export function markExpressUnavailable(): void {
  cachedExpressAvailable = false;
}

export async function isExpressBackendAvailable(): Promise<boolean> {
  if (isSupabaseConfigured) return false;
  if (cachedExpressAvailable !== null) return cachedExpressAvailable;
  if (pendingExpressProbe) return pendingExpressProbe;

  pendingExpressProbe = (async () => {
    try {
      const res = await fetch('/api/health', {
        method: 'GET',
        cache: 'no-store',
        signal: AbortSignal.timeout(2500),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        cachedExpressAvailable = false;
        return false;
      }
      const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      cachedExpressAvailable = Boolean(json?.ok);
      return cachedExpressAvailable;
    } catch {
      cachedExpressAvailable = false;
      return false;
    } finally {
      pendingExpressProbe = null;
    }
  })();

  return pendingExpressProbe;
}

/**
 * Mengajukan jadwal kunjungan (Supabase -> Express API -> fallback lokal browser).
 */
export async function submitVisitBooking(
  payload: Omit<VisitBooking, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
): Promise<VisitBooking> {
  if (isSupabaseConfigured) {
    return sbSubmitVisitBooking(payload);
  }
  if (await isExpressBackendAvailable()) {
    const res = await fetch('/api/public/visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      visit?: VisitBooking;
      error?: string;
    };
    if (!res.ok || !json.ok || !json.visit) {
      throw new Error(json.error || 'Gagal mengajukan kunjungan.');
    }
    return json.visit;
  }
  return mockSubmitVisitBooking(payload);
}

/**
 * Mengecek status persetujuan pengajuan kunjungan berdasarkan kode tiket BSB-VIS-*.
 */
export async function lookupVisitTicket(
  ticketCode: string,
): Promise<PublicVisitLookupResult | null> {
  if (isSupabaseConfigured) {
    return sbLookupVisitTicket(ticketCode);
  }
  const clean = ticketCode.trim().toUpperCase();
  if (!/^BSB-VIS-[A-Z0-9]{4,10}$/.test(clean)) {
    return null;
  }
  if (await isExpressBackendAvailable()) {
    const res = await fetch(
      `/api/public/visits/lookup?ticketCode=${encodeURIComponent(clean)}`,
    );
    if (res.status === 404) return null;
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      result?: PublicVisitLookupResult;
      visit?: PublicVisitLookupResult;
      error?: string;
    };
    const found = json.result ?? json.visit;
    if (!res.ok || !json.ok || !found) {
      return null;
    }
    return found;
  }
  return mockLookupVisitByTicket(clean);
}
