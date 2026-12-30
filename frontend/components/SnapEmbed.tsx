"use client";

import { useEffect } from "react";

/**
 * Widget d'embed officiel Snapchat.
 *
 * embed.js (https://www.snapchat.com/embed.js) :
 *  - cherche les <blockquote class="snapchat-embed">,
 *  - lit data-snapchat-embed-url / -width / -height,
 *  - cree une <iframe src={cette URL}> et REMPLACE le blockquote par l'iframe,
 *  - expose le retraitement via window.dispatchEvent(new Event("loadEmbed")).
 *
 * Comme embed.js remplace le blockquote hors de React, on encapsule le
 * blockquote dans un <div> que React controle : au remount (key={username}
 * cote parent) React retire ce div et tout son contenu (y compris l'iframe
 * injectee), puis remonte un blockquote neuf.
 *
 * L'URL doit etre passee telle quelle (PAS de encodeURIComponent sur l'URL
 * complete) : embed.js la met directement dans iframe.src.
 */
export default function SnapEmbed({ username }: { username: string }) {
  const clean = username.trim();
  const profileUrl = `https://www.snapchat.com/@${clean}`;
  const embedUrl = `${profileUrl}/embed`;

  // Log de la valeur exacte injectee, juste avant le rendu (demande de debug).
  if (typeof window !== "undefined") {
    // eslint-disable-next-line no-console
    console.log("[SnapEmbed] data-snapchat-embed-url =", JSON.stringify(embedUrl));
  }

  useEffect(() => {
    // Le blockquote vient d'etre (re)monte : on demande a embed.js de le traiter.
    const t = setTimeout(() => {
      try {
        window.dispatchEvent(new Event("loadEmbed"));
      } catch {
        /* embed.js pas encore charge : il traitera le blockquote a son chargement */
      }
    }, 60);
    return () => clearTimeout(t);
  }, [clean]);

  return (
    <div>
      <blockquote
        className="snapchat-embed"
        data-snapchat-embed-url={embedUrl}
        data-snapchat-embed-width="300"
        data-snapchat-embed-height="340"
        style={{ margin: 0 }}
      >
        <a href={profileUrl}>@{clean}</a>
      </blockquote>
    </div>
  );
}
