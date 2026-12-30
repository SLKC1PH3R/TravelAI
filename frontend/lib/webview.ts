"use client";

import { useEffect, useState } from "react";

/** La PWA tourne-t-elle en mode installe (standalone) ? */
export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    // iOS Safari "ajoute a l'ecran d'accueil"
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

/** Navigateur integre de Snapchat (webview) ? Restreint les cookies -> casse le PKCE OAuth. */
export function isSnapchatWebview(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Snapchat/i.test(navigator.userAgent || "") && !isStandalone();
}

export function isIosDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
}

/** Tente d'ouvrir l'URL courante dans le navigateur systeme (hors webview). */
export function openInSystemBrowser(): void {
  try {
    window.open(window.location.href, "_blank", "noopener");
  } catch {
    /* certaines webviews bloquent window.open : l'utilisateur suit les instructions */
  }
}

/**
 * Detection cote client uniquement (via useEffect) pour eviter tout mismatch
 * d'hydratation : au premier rendu (SSR + hydratation) on renvoie `false`,
 * puis on met a jour apres le montage.
 */
export function useSnapWebview(): { isWebview: boolean; isIos: boolean } {
  const [state, setState] = useState({ isWebview: false, isIos: false });
  useEffect(() => {
    setState({ isWebview: isSnapchatWebview(), isIos: isIosDevice() });
  }, []);
  return state;
}
