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
import {
  AlertIcon,
  CheckCircleIcon,
  CloseIcon,
  ExternalIcon,
  LogOutIcon,
  MenuIcon,
  MusicIcon,
  ShieldIcon,
  SlidersIcon,
} from "./admin-icons";
import { AdminWorkspaceSkeleton } from "./admin-skeleton";
import { ChantsManager } from "./chants-manager";
import { ConfirmModal, type ModalConfig } from "./confirm-modal";
import { LoginForm } from "./login-form";
import { PasswordManager } from "./password-manager";
import { SettingsManager } from "./settings-manager";

type AdminSection = "chants" | "settings" | "security";

export interface ToastNotice {
  tone: "success" | "error";
  message: string;
}

export function AdminDashboard() {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [booting, setBooting] = useState(true);
  const [activeSection, setActiveSection] = useState<AdminSection>("chants");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [chants, setChants] = useState<Chant[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({});
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const [modal, setModal] = useState<ModalConfig | null>(null);
  const modalResolverRef = useRef<((confirmed: boolean) => void) | null>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((notice: ToastNotice) => {
    setToast(notice);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 5000);
  }, []);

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
    setMobileNavOpen(false);
  }, []);

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        showToast({ tone: "error", message: "Sesi berakhir. Silakan masuk kembali." });
        return;
      }
      const message = err instanceof Error ? err.message : "Terjadi kesalahan pada server.";
      showToast({ tone: "error", message });
    },
    [logout, showToast],
  );

  const loadData = useCallback(
    async (token: string) => {
      setLoadingData(true);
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

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileNavOpen(false);
        mobileMenuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileNavOpen]);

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

  const navItems: Array<{
    id: AdminSection;
    label: string;
    badge?: number;
    icon: typeof MusicIcon;
  }> = [
    { id: "chants", label: "Chants", badge: chants.length, icon: MusicIcon },
    { id: "settings", label: "Pengaturan Situs", icon: SlidersIcon },
    { id: "security", label: "Keamanan", icon: ShieldIcon },
  ];

  const selectSection = (section: AdminSection) => {
    setActiveSection(section);
    setMobileNavOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center gap-3 px-2 py-2">
          <img
            src="/assets/images/logo-civilion.jpg"
            alt="Logo CIVILION 1949"
            width={34}
            height={34}
            className="h-8 w-8 rounded-full object-contain"
          />
          <div className="min-w-0">
            <p className="m-0 truncate text-sm font-semibold text-admin-ink">CIVILION 1949</p>
            <p className="m-0 text-xs text-muted-light">Admin Katalog</p>
          </div>
        </div>

        <nav aria-label="Menu admin" className="mt-6 space-y-1">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => selectSection(item.id)}
                className={`flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-lg border px-3 text-left text-sm transition-colors ${
                  active
                    ? "border-line-light bg-white font-semibold text-admin-ink shadow-[0_1px_2px_rgba(17,17,17,0.04)]"
                    : "border-transparent font-medium text-muted-light hover:bg-black/[0.04] hover:text-admin-ink"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={active ? "h-4 w-4 text-crimson-dark" : "h-4 w-4"} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined ? (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${
                      active ? "bg-admin-rail font-semibold text-admin-ink" : "text-muted-light"
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1 border-t border-line-light pt-4">
        <p className="m-0 truncate px-3 pb-2 text-xs text-muted-light">{session.user.email}</p>
        <Link
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-light transition-colors hover:bg-black/[0.04] hover:text-admin-ink"
        >
          <ExternalIcon />
          <span>Lihat Situs</span>
        </Link>
        <button
          type="button"
          onClick={logout}
          className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-crimson-dark transition-colors hover:bg-[#fef2f2]"
        >
          <LogOutIcon />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="hidden border-r border-line-light bg-admin-rail lg:sticky lg:top-0 lg:block lg:h-dvh">
          {renderSidebarContent()}
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line-light bg-admin-rail/95 px-4 backdrop-blur-sm lg:hidden">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/images/logo-civilion.jpg"
                alt="CIVILION 1949"
                width={28}
                height={28}
                className="h-7 w-7 rounded-full object-contain"
              />
              <span className="text-sm font-semibold text-admin-ink">CIVILION Admin</span>
            </div>
            <button
              ref={mobileMenuBtnRef}
              type="button"
              aria-expanded={mobileNavOpen}
              aria-controls="admin-mobile-drawer"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-line-light bg-white px-3 text-xs font-semibold text-admin-ink"
            >
              <MenuIcon className="h-4 w-4" />
              <span>Menu</span>
            </button>
          </header>

          {mobileNavOpen ? (
            <div className="fixed inset-0 z-40 lg:hidden">
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => {
                  setMobileNavOpen(false);
                  mobileMenuBtnRef.current?.focus();
                }}
                className="fixed inset-0 bg-ink/45"
              />
              <aside
                id="admin-mobile-drawer"
                className="relative z-10 h-full w-[272px] max-w-[85vw] border-r border-line-light bg-admin-rail shadow-2xl"
              >
                <div className="flex justify-end px-3 pt-3">
                  <button
                    type="button"
                    aria-label="Tutup menu"
                    onClick={() => {
                      setMobileNavOpen(false);
                      mobileMenuBtnRef.current?.focus();
                    }}
                    className="grid h-10 w-10 place-items-center rounded-lg text-muted-light hover:bg-black/5 hover:text-admin-ink"
                  >
                    <CloseIcon />
                  </button>
                </div>
                <div className="h-[calc(100%-52px)]">{renderSidebarContent()}</div>
              </aside>
            </div>
          ) : null}

          <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
            {toast ? (
              <div
                role={toast.tone === "error" ? "alert" : "status"}
                className={`mb-6 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
                  toast.tone === "error"
                    ? "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]"
                    : "border-[#bbf7d0] bg-[#dcfce7] text-[#166534]"
                }`}
              >
                <span className="flex items-center gap-2.5 font-medium">
                  {toast.tone === "error" ? <AlertIcon /> : <CheckCircleIcon />}
                  <span>{toast.message}</span>
                </span>
                <button
                  type="button"
                  aria-label="Tutup notifikasi"
                  onClick={() => setToast(null)}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-md opacity-75 hover:opacity-100"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            {loadingData ? (
              <div aria-busy="true" className="grid grid-cols-1 gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                <span role="status" className="sr-only">
                  Memuat data chant dan pengaturan...
                </span>
                <div className="space-y-3 rounded-xl border border-line-light bg-white p-5">
                  <div className="skeleton-light h-10 w-full rounded-lg" />
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="skeleton-light h-14 w-full rounded-lg" />
                  ))}
                </div>
                <div className="space-y-4 rounded-xl border border-line-light bg-white p-6">
                  <div className="skeleton-light h-6 w-40 rounded" />
                  <div className="skeleton-light h-10 w-full rounded-lg" />
                  <div className="skeleton-light h-48 w-full rounded-lg" />
                </div>
              </div>
            ) : activeSection === "chants" ? (
              <ChantsManager
                token={session.access_token}
                chants={chants}
                onRefresh={() => loadData(session.access_token)}
                onNotify={showToast}
                onError={handleApiError}
                openModal={openModal}
              />
            ) : activeSection === "settings" ? (
              <SettingsManager
                token={session.access_token}
                initialSettings={settings}
                onUpdated={setSettings}
                onNotify={showToast}
                onError={handleApiError}
                openModal={openModal}
              />
            ) : (
              <PasswordManager
                token={session.access_token}
                adminEmail={session.user.email}
                onNotify={showToast}
                onError={handleApiError}
              />
            )}
          </main>
        </div>
      </div>

      <ConfirmModal modal={modal} onResolve={resolveModal} />
    </>
  );
}
