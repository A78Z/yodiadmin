import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import "@/components/admin-refonte.css";
import { Toaster } from "sonner";
import { ProviderSession } from "@/components/ProviderSession";

// Mêmes polices que la boutique.
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["SOFT", "opsz"] });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Yodi-K, administration", template: "%s | Yodi-K, administration" },
  description: "Commandes, produits et clientes de la boutique Yodi-K.",
  icons: { icon: "/logo.png", shortcut: "/logo.png", apple: "/logo.png" },
  robots: { index: false, follow: false },
  formatDetection: { email: false, address: false, telephone: false },
};

// `cover` : le menu du bas descend jusqu'au bord sur iPhone, avec une marge de sécurité en CSS.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#faf7f2" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Les polices sont déclarées sur <html> : les variables de :root (globals.css) en ont besoin.
    <html lang="fr" className={`${fraunces.variable} ${dmSans.variable}`}>
      <body>
        <ProviderSession>
          {children}
          <Toaster position="top-center" toastOptions={{ className: "avis" }} />
        </ProviderSession>
      </body>
    </html>
  );
}
