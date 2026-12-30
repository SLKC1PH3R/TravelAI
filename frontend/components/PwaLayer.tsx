"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export default function PwaLayer() {
  const { dict } = useLocale();
  const [isSnapWebview, setIsSnapWebview] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosInstall, setShowIosInstall] = useState(false);
  const [webviewDismissed, setWebviewDismissed] = useState(false);
  const [installDismissed, setInstallDismissed] = useState(false);
  const [isIos, setIsIos] = useState(false);

  // Enregistrement du service worker.
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  // Detection de l'environnement (user-agent).
  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const ua = navigator.userAgent || "";
    const standalone = isStandalone();

    const snap = /Snapchat/i.test(ua);
    const ios = /iPhone|iPad|iPod/i.test(ua);
    setIsIos(ios);

    if (snap && !standalone) {
      setIsSnapWebview(true);
    }

    // iOS Safari (vrai navigateur, pas une webview, pas deja installe) -> tuto manuel.
    const iosSafari = ios && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
    if (iosSafari && !snap && !standalone) {
      setShowIosInstall(true);
    }

    try {
      if (sessionStorage.getItem("ta-webview-dismissed") === "1") setWebviewDismissed(true);
      if (sessionStorage.getItem("ta-install-dismissed") === "1") setInstallDismissed(true);
    } catch {
      /* sessionStorage indisponible */
    }
  }, []);

  // Android / Chrome : capture du prompt d'installation natif.
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    const installed = () => setInstallEvent(null);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  async function handleInstall() {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice.catch(() => undefined);
    setInstallEvent(null);
  }

  function dismissWebview() {
    setWebviewDismissed(true);
    try {
      sessionStorage.setItem("ta-webview-dismissed", "1");
    } catch {
      /* ignore */
    }
  }

  function dismissInstall() {
    setInstallDismissed(true);
    setShowIosInstall(false);
    try {
      sessionStorage.setItem("ta-install-dismissed", "1");
    } catch {
      /* ignore */
    }
  }

  function openInBrowser() {
    try {
      window.open(window.location.href, "_blank", "noopener");
    } catch {
      /* certaines webviews bloquent window.open : l'utilisateur suit le hint texte */
    }
  }

  const showWebviewBanner = isSnapWebview && !webviewDismissed;
  const showInstallCard =
    !installDismissed && !isSnapWebview && (installEvent !== null || showIosInstall);

  return (
    <>
      {showWebviewBanner && (
        <div
          role="region"
          aria-label={dict.pwa.webviewTitle}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 9999,
            background: "#0D0D0D",
            color: "#fff",
            padding: "10px 14px",
            display: "flex",
            alignItems: "center",
            gap: 12,
            boxShadow: "0 2px 12px rgba(0,0,0,0.25)",
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{dict.pwa.webviewTitle}</div>
            <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.75)", lineHeight: 1.35 }}>
              {isIos ? dict.pwa.webviewIosHint : dict.pwa.webviewDesc}
            </div>
          </div>
          {!isIos && (
            <button
              onClick={openInBrowser}
              style={{
                flexShrink: 0,
                background: "#FFFC00",
                color: "#0D0D0D",
                border: "none",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 12.5,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {dict.pwa.webviewButton}
            </button>
          )}
          <button
            onClick={dismissWebview}
            aria-label={dict.pwa.dismiss}
            style={{
              flexShrink: 0,
              background: "none",
              border: "none",
              color: "rgba(255,255,255,0.6)",
              fontSize: 20,
              lineHeight: 1,
              padding: 4,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>
      )}

      {showInstallCard && (
        <div
          role="dialog"
          aria-label={installEvent ? dict.pwa.installTitle : dict.pwa.iosInstallTitle}
          style={{
            position: "fixed",
            bottom: 16,
            left: 16,
            right: 16,
            zIndex: 9998,
            maxWidth: 420,
            margin: "0 auto",
            background: "#fff",
            border: "0.5px solid rgba(0,0,0,0.1)",
            borderRadius: 16,
            boxShadow: "0 12px 40px rgba(0,0,0,0.18)",
            padding: "14px 16px",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <img
            src="/icon-192.png"
            alt=""
            width={44}
            height={44}
            style={{ borderRadius: 10, flexShrink: 0 }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            {installEvent ? (
              <>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0D0D0D" }}>{dict.pwa.installTitle}</div>
                <div style={{ fontSize: 12, color: "#6B6B6B", lineHeight: 1.4 }}>{dict.pwa.installDesc}</div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0D0D0D" }}>{dict.pwa.iosInstallTitle}</div>
                <div style={{ fontSize: 12, color: "#6B6B6B", lineHeight: 1.4 }}>
                  {dict.pwa.iosInstallStep1} &nbsp;→&nbsp; {dict.pwa.iosInstallStep2}
                </div>
              </>
            )}
          </div>
          {installEvent ? (
            <button
              onClick={handleInstall}
              style={{
                flexShrink: 0,
                background: "#FFFC00",
                color: "#0D0D0D",
                border: "none",
                borderRadius: 10,
                padding: "9px 14px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {dict.pwa.installButton}
            </button>
          ) : (
            <button
              onClick={dismissInstall}
              aria-label={dict.pwa.dismiss}
              style={{
                flexShrink: 0,
                background: "none",
                border: "none",
                color: "#B0B0B0",
                fontSize: 22,
                lineHeight: 1,
                padding: 4,
                cursor: "pointer",
              }}
            >
              ×
            </button>
          )}
        </div>
      )}
    </>
  );
}
