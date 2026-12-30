"use client";

import { useEffect, useRef } from "react";

const EMBED_SRC = "https://www.snapchat.com/embed.js";

/**
 * embed.js ne retraite que les <blockquote.snapchat-embed> presents au chargement
 * initial. Quand on remonte un blockquote (nouveau pseudo), on force un retraitement :
 * via une API globale si embed.js en expose une, sinon en re-injectant le script.
 */
function reprocessSnapEmbeds() {
  const w = window as unknown as Record<string, any>;
  const candidates = [
    w.snapchat?.embeds?.process,
    w.snapchat?.embed?.process,
    w.snapchat?.process,
    w.SnapKit?.embeds?.process,
  ];
  const fn = candidates.find((c) => typeof c === "function");
  if (fn) {
    try {
      fn();
      return;
    } catch {
      /* repli sur la re-injection */
    }
  }
  const s = document.createElement("script");
  s.src = `${EMBED_SRC}?_=${Date.now()}`;
  s.async = true;
  s.onload = () => s.remove();
  s.onerror = () => s.remove();
  document.body.appendChild(s);
}

export default function SnapEmbed({ username }: { username: string }) {
  const ref = useRef<HTMLQuoteElement>(null);

  // key={username} cote parent => ce composant est remonte a chaque pseudo,
  // donc cet effet se rejoue et retraite le nouveau blockquote.
  useEffect(() => {
    const t = setTimeout(reprocessSnapEmbeds, 80);
    return () => clearTimeout(t);
  }, [username]);

  const profileUrl = `https://www.snapchat.com/@${encodeURIComponent(username)}`;

  return (
    <blockquote
      ref={ref}
      className="snapchat-embed"
      data-snapchat-embed-url={`${profileUrl}/embed`}
      data-snapchat-embed-width="300"
      data-snapchat-embed-height="340"
      style={{ margin: 0 }}
    >
      <a href={profileUrl}>@{username}</a>
    </blockquote>
  );
}
