"use client";

import { useEffect, useRef } from "react";

export interface ModalConfig {
  title: string;
  message: string;
  tone?: "default" | "danger";
  confirm?: boolean;
  confirmLabel?: string;
}

interface ConfirmModalProps {
  modal: ModalConfig | null;
  onResolve: (confirmed: boolean) => void;
}

export function ConfirmModal({ modal, onResolve }: ConfirmModalProps) {
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!modal) return;
    primaryRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onResolve(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal, onResolve]);

  if (!modal) return null;

  const isDanger = modal.tone === "danger";
  const confirmText = modal.confirmLabel || (modal.confirm ? "Lanjutkan" : "Tutup");

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-5">
      <button
        type="button"
        aria-label="Tutup dialog"
        onClick={() => onResolve(false)}
        className="fixed inset-0 bg-ink/70"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
        className="relative z-10 w-full max-w-[440px] border-t-4 border-crimson-dark bg-paper p-7 text-ink shadow-2xl"
      >
        <p className="m-0 text-[11px] font-bold uppercase tracking-[0.15em] text-crimson-dark">
          {isDanger ? "Konfirmasi" : "CIVILION Admin"}
        </p>
        <h2
          id="admin-modal-title"
          className="mt-3 font-display text-4xl font-normal uppercase leading-none text-ink"
        >
          {modal.title}
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-muted-light">{modal.message}</p>

        <div className="mt-6 flex justify-end gap-3">
          {modal.confirm ? (
            <button
              type="button"
              onClick={() => onResolve(false)}
              className="min-h-[44px] border border-ink bg-transparent px-4 text-xs font-bold uppercase tracking-[0.08em] text-ink hover:bg-ink/5"
            >
              Batal
            </button>
          ) : null}
          <button
            ref={primaryRef}
            type="button"
            onClick={() => onResolve(true)}
            className={`min-h-[44px] px-5 text-xs font-bold uppercase tracking-[0.08em] text-ivory ${
              isDanger ? "bg-crimson-dark hover:bg-crimson" : "bg-ink hover:bg-ink/85"
            }`}
          >
            {confirmText}
          </button>
        </div>
      </section>
    </div>
  );
}
