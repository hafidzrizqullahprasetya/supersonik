"use client";

import { useEffect, useRef } from "react";
import { CloseIcon } from "./admin-icons";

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
        className="fixed inset-0 bg-ink/50"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
        className="relative z-10 w-full max-w-[420px] rounded-xl border border-line-light bg-white p-6 text-admin-ink shadow-[0_20px_48px_rgba(17,17,17,0.18)]"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="admin-modal-title" className="m-0 text-lg font-semibold text-admin-ink">
            {modal.title}
          </h2>
          <button
            type="button"
            aria-label="Tutup dialog"
            onClick={() => onResolve(false)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-light transition-colors hover:bg-admin-rail hover:text-admin-ink"
          >
            <CloseIcon />
          </button>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-muted-light">{modal.message}</p>

        <div className="mt-6 flex justify-end gap-2.5">
          {modal.confirm ? (
            <button
              type="button"
              onClick={() => onResolve(false)}
              className="h-10 rounded-lg border border-line-light bg-white px-4 text-sm font-medium text-admin-ink transition-colors hover:bg-admin-rail"
            >
              Batal
            </button>
          ) : null}
          <button
            ref={primaryRef}
            type="button"
            onClick={() => onResolve(true)}
            className={`h-10 rounded-lg px-4 text-sm font-medium text-white transition-colors ${
              isDanger ? "bg-crimson-dark hover:bg-crimson" : "bg-admin-ink hover:bg-admin-ink/85"
            }`}
          >
            {confirmText}
          </button>
        </div>
      </section>
    </div>
  );
}
