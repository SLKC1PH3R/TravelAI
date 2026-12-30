"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import { useLocale } from "@/contexts/LocaleContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const PWA_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://travelai.digitalstack.cloud";

// Tentative d'endpoint Snapcode cote Snap. Non documente pour une URL web
// arbitraire : si l'image ne charge pas, on bascule sur le QR code local.
const SNAP_DEEPLINK = `https://app.snapchat.com/web/deeplink/snapcode?data=${encodeURIComponent(
  PWA_URL
)}&type=PNG`;

export default function SnapcodePage() {
  const { locale } = useLocale();
  const [snapFailed, setSnapFailed] = useState(false);
  const qrWrapRef = useRef<HTMLDivElement>(null);

  function downloadPng() {
    const canvas = qrWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "travelai-snapcode.png";
    link.href = (canvas as HTMLCanvasElement).toDataURL("image/png");
    link.click();
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F4F3F1",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "24px",
        WebkitFontSmoothing: "antialiased",
      }}
    >
      <div style={{ position: "absolute", top: 20, right: 20 }}>
        <LanguageSwitcher />
      </div>

      <Link
        href={`/${locale}`}
        style={{ display: "flex", alignItems: "center", gap: 9, textDecoration: "none", marginBottom: 36, marginTop: 8 }}
      >
        <Image src="/voyageur.jpg" alt="TravelAI" width={30} height={30} style={{ borderRadius: 8, objectFit: "cover" }} />
        <span style={{ fontSize: 18, fontWeight: 700, color: "#0D0D0D", letterSpacing: "-0.4px" }}>TravelAI</span>
      </Link>

      <div
        style={{
          background: "#fff",
          borderRadius: 24,
          border: "0.5px solid rgba(0,0,0,0.07)",
          boxShadow: "0 20px 60px rgba(0,0,0,0.06)",
          padding: "40px 36px",
          width: "100%",
          maxWidth: 420,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "#0D0D0D", letterSpacing: "-0.5px", margin: "0 0 8px" }}>
          {locale === "en" ? "Scan to open TravelAI" : "Scanne pour ouvrir TravelAI"}
        </h1>
        <p style={{ fontSize: 13.5, color: "#6B6B6B", lineHeight: 1.5, margin: "0 0 28px" }}>
          {locale === "en"
            ? "Point your camera at the code to open the app."
            : "Pointe ton appareil photo vers le code pour ouvrir l'app."}
        </p>

        <div
          style={{
            position: "relative",
            width: 288,
            height: 288,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#FFFC00",
            borderRadius: 28,
            padding: 24,
            marginBottom: 28,
          }}
        >
          {/* QR code local : toujours rendu (sert a l'affichage de secours ET au telechargement PNG). */}
          <div ref={qrWrapRef} style={{ background: "#fff", padding: 12, borderRadius: 14, lineHeight: 0 }}>
            <QRCodeCanvas value={PWA_URL} size={216} level="M" includeMargin={false} fgColor="#0D0D0D" bgColor="#ffffff" />
          </div>

          {/* Tentative Snapcode officiel, superpose ; retire automatiquement s'il ne charge pas. */}
          {!snapFailed && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={SNAP_DEEPLINK}
              alt="Snapcode TravelAI"
              onError={() => setSnapFailed(true)}
              style={{
                position: "absolute",
                inset: 24,
                width: 240,
                height: 240,
                objectFit: "contain",
                background: "#FFFC00",
                borderRadius: 14,
              }}
            />
          )}
        </div>

        <button
          onClick={downloadPng}
          style={{
            width: "100%",
            background: "#0D0D0D",
            color: "#fff",
            border: "none",
            borderRadius: 12,
            padding: 14,
            fontSize: 14,
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          {locale === "en" ? "Download the code (PNG)" : "Télécharger le code (PNG)"}
        </button>

        <p style={{ fontSize: 11.5, color: "#A0A0A0", lineHeight: 1.5, margin: "16px 0 0", wordBreak: "break-all" }}>
          {PWA_URL}
        </p>
      </div>
    </div>
  );
}
