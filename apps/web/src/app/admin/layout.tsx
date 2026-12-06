import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Admin | CIVILION 1949",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-theme min-h-dvh bg-admin-bg font-sans text-admin-ink selection:bg-crimson-dark/15 selection:text-admin-ink">
      {children}
    </div>
  );
}
