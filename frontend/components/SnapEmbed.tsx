"use client";

import { useEffect, useRef } from "react";

/**
 * Widget d'embed officiel Snapchat (https://www.snapchat.com/embed.js).
 *
 * embed.js cherche les <blockquote class="snapchat-embed">, lit
 * data-snapchat-embed-url/-width/-height, cree une <iframe src={url}> et
 * REMPLACE le blockquote par l'iframe. Il expose le retraitement via
 * window.dispatchEvent(new Event("loadEmbed")) — appel SYNCHRONE : juste apres
 * le dispatch, l'iframe existe deja dans le DOM.
 *
 * Detection succes/echec : l'iframe est cross-origin, on ne peut donc PAS lire
 * son contenu. "Succes" = l'iframe a declenche un evenement `load` avant le
 * timeout ; "echec" = aucun chargement dans le delai (profil introuvable/prive,
 * reseau, WAF...). On ne peut pas distinguer un vrai profil d'une page d'erreur
 * servie en 200 — c'est la limite du cross-origin.
 *
 * Le rognage (ne montrer que l'avatar + le nom) est fait par le CONTENEUR parent
 * (hauteur fixe + overflow:hidden), pas ici.
 */
const EMBED_WIDTH = 300;
const EMBED_HEIGHT = 340;
const TIMEOUT_MS = 8000;

export default function SnapEmbed({
  username,
  onResult,
}: {
  username: string;
  onResult?: (ok: boolean) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const clean = username.trim();
  const profileUrl = `https://www.snapchat.com/@${clean}`;
  const embedUrl = `${profileUrl}/embed`;

  // Log de la valeur exacte injectee, juste avant le rendu (demande de debug).
  if (typeof window !== "undefined") {
    // eslint-disable-next-line no-console
    console.log("[SnapEmbed] data-snapchat-embed-url =", JSON.stringify(embedUrl));
  }

  useEffect(() => {
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      onResultRef.current?.(ok);
    };

    let boundIframe: HTMLIFrameElement | null = null;
    const bind = (iframe: HTMLIFrameElement) => {
      if (iframe === boundIframe) return;
      boundIframe = iframe;
      iframe.addEventListener("load", () => finish(true), { once: true });
      iframe.addEventListener("error", () => finish(false), { once: true });
    };

    const kick = setTimeout(() => {
      try {
        // Dispatch synchrone : embed.js traite le blockquote immediatement si charge.
        window.dispatchEvent(new Event("loadEmbed"));
      } catch {
        /* embed.js pas encore charge : il traitera le blockquote a son chargement */
      }
      const iframe = wrapRef.current?.querySelector("iframe");
      if (iframe) bind(iframe as HTMLIFrameElement);
    }, 60);

    // Filet de securite : embed.js peut arriver plus tard (lazy) et creer l'iframe
    // sans qu'on ait pu l'attacher au moment du dispatch.
    const poll = setInterval(() => {
      const iframe = wrapRef.current?.querySelector("iframe");
      if (iframe) bind(iframe as HTMLIFrameElement);
    }, 150);

    const timeout = setTimeout(() => finish(false), TIMEOUT_MS);

    return () => {
      clearTimeout(kick);
      clearTimeout(timeout);
      clearInterval(poll);
      done = true;
    };
  }, [clean]);

  return (
    <div ref={wrapRef} style={{ width: EMBED_WIDTH, lineHeight: 0 }}>
      <blockquote
        className="snapchat-embed"
        data-snapchat-embed-url={embedUrl}
        data-snapchat-embed-width={String(EMBED_WIDTH)}
        data-snapchat-embed-height={String(EMBED_HEIGHT)}
        style={{ margin: 0 }}
      >
        <a href={profileUrl}>@{clean}</a>
      </blockquote>
    </div>
  );
}
