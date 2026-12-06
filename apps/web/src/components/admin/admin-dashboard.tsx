"use client";

import type { Chant, SiteSettings } from "@civilion/shared";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiError,
  fetchAdminSettings,
  getStoredSession,
  listAdminChants,
  type StoredSession,
  saveStoredSession,
  verifyAdminSession,
} from "@/lib/api";
import { AdminWorkspaceSkeleton } from "./admin-skeleton";
import { ChantsManager } from "./chants-manager";
import { ConfirmModal, type ModalConfig } from "./confirm-modal";
import { LoginForm } from "./login-form";
import { PasswordManager } from "./password-manager";
import { SettingsManager } from "./settings-manager";

type AdminTab = "chants" | "settings" | "security";

export function AdminDashboard() {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [booting, setBooting] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>("chants");
  const [chants, setChants] = useState<Chant[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({});
  const [loadingData, setLoadingData] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [modal, setModal] = useState<ModalConfig | null>(null);
  const modalResolverRef = useRef<((confirmed: boolean) => void) | null>(null);

  const openModal = useCallback((config: ModalConfig) => {
    return new Promise<boolean>((resolve) => {
      modalResolverRef.current = resolve;
      setModal(config);
    });
  }, []);

  const resolveModal = useCallback((confirmed: boolean) => {
    setModal(null);
    const resolver = modalResolverRef.current;
    modalResolverRef.current = null;
    resolver?.(confirmed);
  }, []);

  const logout = useCallback(() => {
    saveStoredSession(null);
    setSession(null);
    setChants([]);
    setSettings({});
  }, []);

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        void openModal({
          title: "Sesi berakhir",
          message: "Silakan masuk kembali untuk melanjutkan.",
          tone: "danger",
        });
        return;
      }
      const message = err instanceof Error ? err.message : "Terjadi kesalahan pada server.";
      setStatusError(message);
      void openModal({ title: "Gagal memproses", message, tone: "danger" });
    },
    [logout, openModal],
  );

  const loadData = useCallback(
    async (token: string) => {
      setLoadingData(true);
      setStatusError(null);
      try {
        const [chantRows, settingRows] = await Promise.all([
          listAdminChants(token),
          fetchAdminSettings(token),
        ]);
        setChants(chantRows);
        setSettings(settingRows);
      } catch (err) {
        handleApiError(err);
      } finally {
        setLoadingData(false);
      }
    },
    [handleApiError],
  );

  useEffect(() => {
    let active = true;
    const stored = getStoredSession();
    if (!stored) {
      setBooting(false);
      return;
    }

    verifyAdminSession(stored.access_token)
      .then((res) => {
        if (!active) return;
        const verified: StoredSession = { access_token: stored.access_token, user: res.user };
        saveStoredSession(verified);
        setSession(verified);
        void loadData(verified.access_token);
      })
      .catch(() => {
        if (!active) return;
        saveStoredSession(null);
        setSession(null);
      })
      .finally(() => {
        if (active) setBooting(false);
      });

    return () => {
      active = false;
    };
  }, [loadData]);

  if (booting) {
    return <AdminWorkspaceSkeleton label="Memeriksa sesi admin..." />;
  }

  if (!session) {
    return (
      <LoginForm
        onSuccess={(next) => {
          setSession(next);
          void loadData(next.access_token);
        }}
      />
    );
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: "chants", label: "Chants & lirik" },
    { id: "settings", label: "Pengaturan halaman" },
    { id: "security", label: "Keamanan" },
  ];

  return (
    <>
      <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-10 sm:py-12">
        <header className="flex flex-wrap items-end justify-between gap-6 border-b border-ink pb-7">
          <div>
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-crimson-dark">
              Civilion 1949 Control Room
            </p>
            <h1 className="mt-1 font-display text-[clamp(44px,7vw,92px)] font-normal uppercase leading-[0.88] text-ink">
              CIVILION <em className="text-outline-crimson not-italic">ADMIN.</em>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center border border-line-light px-4 text-xs font-bold uppercase tracking-[0.08em] text-ink hover:border-ink"
            >
              Lihat website
            </Link>
            <button
              type="button"
              onClick={logout}
              className="min-h-[44px] border border-crimson-dark px-4 text-xs font-bold uppercase tracking-[0.08em] text-crimson-dark hover:bg-crimson-dark hover:text-ivory"
            >
              Keluar
            </button>
          </div>
        </header>

        {statusError ? (
          <p
            role="alert"
            className="mt-5 border-l-2 border-crimson-dark bg-crimson-dark/10 px-4 py-2.5 text-xs font-medium text-crimson-dark"
          >
            {statusError}
          </p>
        ) : null}

        <div
          role="tablist"
          aria-label="Bagian admin"
          className="my-8 flex gap-6 overflow-x-auto border-b border-line-light"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                id={`tab-${tab.id}`}
                type="button"
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] shrink-0 border-b-2 pb-3 text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                  selected
                    ? "border-crimson-dark text-ink"
                    : "border-transparent text-muted-light hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {loadingData ? (
          <div aria-busy="true" className="grid grid-cols-1 gap-10 lg:grid-cols-[0.92fr_1.08fr]">
            <span role="status" className="sr-only">
              Memuat data chant dan pengaturan...
            </span>
            <div className="space-y-3 border-t-2 border-ink pt-4">
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <div
                  key={row}
                  className="flex items-center justify-between border-b border-line-light py-3"
                >
                  <div className="space-y-2">
                    <div className="skeleton-light h-5 w-48 rounded-[2px] sm:w-64" />
                    <div className="skeleton-light h-3 w-28 rounded-[2px]" />
                  </div>
                  <div className="skeleton-light h-11 w-16 rounded-[2px]" />
                </div>
              ))}
            </div>
            <div className="space-y-4 border border-line-light bg-white/40 p-6">
              <div className="skeleton-light h-7 w-40 rounded-[2px]" />
              <div className="skeleton-light h-11 w-full rounded-[2px]" />
              <div className="skeleton-light h-44 w-full rounded-[2px]" />
            </div>
          </div>
        ) : (
          <>
            <section
              id="panel-chants"
              role="tabpanel"
              aria-labelledby="tab-chants"
              hidden={activeTab !== "chants"}
            >
              <ChantsManager
                token={session.access_token}
                chants={chants}
                onRefresh={() => loadData(session.access_token)}
                onError={handleApiError}
                openModal={openModal}
              />
            </section>

            <section
              id="panel-settings"
              role="tabpanel"
              aria-labelledby="tab-settings"
              hidden={activeTab !== "settings"}
            >
              <SettingsManager
                token={session.access_token}
                initialSettings={settings}
                onUpdated={setSettings}
                onError={handleApiError}
                openModal={openModal}
              />
            </section>

            <section
              id="panel-security"
              role="tabpanel"
              aria-labelledby="tab-security"
              hidden={activeTab !== "security"}
            >
              <PasswordManager
                token={session.access_token}
                adminEmail={session.user.email}
                onError={handleApiError}
                openModal={openModal}
              />
            </section>
          </>
        )}
      </main>

      <ConfirmModal modal={modal} onResolve={resolveModal} />
    </>
  );
}
