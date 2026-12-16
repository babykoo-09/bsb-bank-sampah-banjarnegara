'use client';

import {
  Download,
  Eye,
  FileImage,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import React, { useEffect, useId, useState } from 'react';
import {
  compressPaymentProofToDataUrl,
  isSafeProofImageDataUrl,
} from '../../lib/validators';
import type { PaymentMethod } from '../../types/bsb';

interface PaymentProofUploaderProps {
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  method: PaymentMethod;
  label?: string;
  helperText?: string;
  compact?: boolean;
}

export const PaymentProofUploader: React.FC<PaymentProofUploaderProps> = ({
  value,
  onChange,
  method,
  label,
  helperText,
  compact = false,
}) => {
  const inputId = useId();
  const [processing, setProcessing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  const safeValue = isSafeProofImageDataUrl(value) ? value : undefined;

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewOpen]);

  const resolvedLabel =
    label ??
    (method === 'transfer_bank'
      ? 'Unggah Foto / Screenshot Bukti Transfer Bank'
      : method === 'qris'
        ? 'Unggah Screenshot Bukti Pembayaran QRIS'
        : 'Unggah Foto Bukti Pembayaran (Opsional)');

  const resolvedHelper =
    helperText ??
    (method === 'transfer_bank' || method === 'qris'
      ? 'Disarankan untuk metode Transfer Bank & QRIS (JPG, PNG, WebP · dikompresi otomatis).'
      : 'Opsional untuk COD — dapat diunggah jika membayar via kurir/nontunai.');

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    setProcessing(true);
    try {
      const compressed = await compressPaymentProofToDataUrl(file);
      onChange(compressed);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Gagal memproses gambar bukti transaksi.',
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className={`${
        compact ? 'p-3' : 'p-3.5'
      } bg-[var(--bg)] border-[3px] border-[var(--border)] space-y-2.5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <label
            htmlFor={inputId}
            className="block font-display text-xs uppercase tracking-wider text-[var(--text-primary)]"
          >
            {resolvedLabel}
          </label>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
            {resolvedHelper}
          </p>
        </div>
        {(method === 'transfer_bank' || method === 'qris') && (
          <span className="px-2 py-0.5 text-[10px] font-ui font-bold uppercase tracking-wider ds-status-info shrink-0">
            {method === 'transfer_bank' ? 'Bukti TF' : 'Bukti QRIS'}
          </span>
        )}
      </div>

      <input
        id={inputId}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileSelect}
        className="sr-only"
      />

      {uploadError && (
        <div role="alert" className="p-2.5 ds-status-err text-xs font-semibold">
          {uploadError}
        </div>
      )}

      {safeValue ? (
        <div className="flex flex-wrap items-center gap-3 p-2.5 bg-[var(--surface)] border-[2px] border-[var(--border)]">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="relative group shrink-0 border-[2px] border-[var(--border)] bg-white overflow-hidden cursor-pointer"
            title="Klik untuk memperbesar bukti transaksi"
          >
            <img
              src={safeValue}
              alt="Pratinjau bukti transaksi"
              className="w-16 h-16 object-cover block"
            />
            <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
              <ZoomIn className="w-4 h-4" />
            </span>
          </button>

          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-bold text-[var(--ok-text)] flex items-center gap-1.5">
              <FileImage className="w-3.5 h-3.5 shrink-0" />
              <span>Bukti transaksi siap dikirim</span>
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 cprep-btn-glass text-[11px] font-semibold cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                <span>Perbesar</span>
              </button>
              <label
                htmlFor={inputId}
                className="inline-flex items-center gap-1 px-2.5 py-1 cprep-btn-glass text-[11px] font-semibold cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>{processing ? 'Memproses...' : 'Ganti Foto'}</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setUploadError('');
                  onChange(undefined);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] raw-btn-destructive cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className="flex flex-col sm:flex-row items-center justify-center gap-2 px-3 py-3 border-[2px] border-dashed border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-strong)] transition-colors cursor-pointer text-xs font-semibold text-[var(--text-primary)]"
        >
          <Upload className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
          <span>
            {processing
              ? 'Mengompresi gambar bukti transaksi...'
              : 'Pilih Foto / Screenshot Bukti Transaksi (JPG / PNG / WebP)'}
          </span>
        </label>
      )}

      {previewOpen && safeValue && (
        <PaymentProofLightbox
          proofUrl={safeValue}
          title="Pratinjau Bukti Transaksi"
          subtitle="Pastikan nominal, tanggal, dan nomor referensi terlihat jelas."
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
};

interface PaymentProofBadgeProps {
  proofUrl?: string;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export const PaymentProofBadge: React.FC<PaymentProofBadgeProps> = ({
  proofUrl,
  title = 'Bukti Transaksi Pembayaran',
  subtitle,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const safeUrl = isSafeProofImageDataUrl(proofUrl) ? proofUrl : undefined;

  if (!safeUrl) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-2 border-[2px] border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-strong)] transition-colors cursor-pointer ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        } font-semibold text-[var(--text-primary)]`}
      >
        <img
          src={safeUrl}
          alt={title}
          className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} object-cover border border-[var(--border)] bg-white shrink-0`}
        />
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <Eye className="w-3.5 h-3.5 text-[var(--accent-text)]" />
          <span>Lihat Bukti Bayar</span>
        </span>
      </button>

      {open && (
        <PaymentProofLightbox
          proofUrl={safeUrl}
          title={title}
          subtitle={subtitle}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
};

interface PaymentProofLightboxProps {
  proofUrl: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

const PaymentProofLightbox: React.FC<PaymentProofLightboxProps> = ({
  proofUrl,
  title,
  subtitle,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!isSafeProofImageDataUrl(proofUrl)) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#000000]/80 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl cprep-card-elevated p-5 space-y-4 max-h-[92vh] flex flex-col"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-bold uppercase text-[var(--text-primary)] truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[var(--text-muted)] mt-0.5 break-words">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau bukti transaksi"
            className="p-1.5 cprep-btn-glass cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-auto bg-[var(--bg)] border-[3px] border-[var(--border)] p-3 flex items-center justify-center">
          <img
            src={proofUrl}
            alt={title}
            className="max-w-full max-h-[65vh] object-contain"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <a
            href={proofUrl}
            download="bukti-transaksi-bsb.jpg"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 cprep-btn-glass text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-text)]" />
            <span>Unduh Bukti</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 cprep-btn-primary text-xs font-bold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
