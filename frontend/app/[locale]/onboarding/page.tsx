"use client";

import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import Script from "next/script";
import { submitOnboarding } from "@/lib/api";
import SnapEmbed from "@/components/SnapEmbed";
import { DEMO_AVATAR, DEMO_EMAIL, DEMO_LOGIN, DEMO_NAME, DEMO_PSEUDO } from "@/lib/demo";
import SplashScreen from "@/components/SplashScreen";
import { useLocale } from "@/contexts/LocaleContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const CSS = `
  .ta-onb-root { background: #F4F3F1; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; -webkit-font-smoothing: antialiased; position: relative; }
  .ta-onb-card { background: #fff; border-radius: 20px; border: 0.5px solid rgba(0,0,0,0.07); box-shadow: 0 20px 60px rgba(0,0,0,0.06); padding: 36px 32px; width: 340px; flex-shrink: 0; }
  .ta-onb-input { width: 100%; padding: 12px 14px; border: 1px solid rgba(0,0,0,0.15); border-radius: 10px; font-size: 14px; color: #0D0D0D; outline: none; background: #FAFAFA; }
  .ta-onb-input:focus { border-color: #0D0D0D; }
  .ta-onb-submit { transition: transform .18s ease, box-shadow .18s ease; }
  .ta-onb-submit:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.12); }
  .ta-onb-submit:disabled { opacity: 0.5; cursor: default; transform: none; box-shadow: none; }
  .ta-onb-input:disabled { background: #F0F0EE; color: #6B6B6B; cursor: not-allowed; }
  .ta-onb-input[readonly] { background: #F5F5F3; color: #0D0D0D; cursor: default; }

  @keyframes ta-onb-hint-fade { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
  .ta-onb-hint-popup { animation: ta-onb-hint-fade 0.35s ease forwards; }

  .ta-onb-flex { display: flex; align-items: center; justify-content: center; gap: 0; width: 100%; max-width: 900px; }

  .ta-onb-connector { width: 70px; height: 26px; position: relative; flex-shrink: 0; }
  .ta-onb-connector::before {
    content: ''; position: absolute; top: 50%; left: 2px; right: 2px; height: 2px;
    background: repeating-linear-gradient(to right, rgba(13,13,13,0.18) 0 6px, transparent 6px 12px);
    transform: translateY(-50%);
  }
  .ta-onb-dot {
    position: absolute; top: 50%; width: 8px; height: 8px; border-radius: 50%;
    background: #FFFC00; border: 1.5px solid #0D0D0D; transform: translateY(-50%);
    animation: ta-onb-flow 1.8s linear infinite; opacity: 0;
  }
  .ta-onb-dot:nth-child(2) { animation-delay: 0.45s; }
  .ta-onb-dot:nth-child(3) { animation-delay: 0.9s; }
  @keyframes ta-onb-flow {
    0% { left: -4px; opacity: 0; }
    12% { opacity: 1; }
    88% { opacity: 1; }
    100% { left: 100%; opacity: 0; }
  }

  .ta-onb-flip-scene { width: 340px; flex-shrink: 0; perspective: 1400px; transition: width 0.3s ease; }
  .ta-onb-flip-card { position: relative; width: 100%; min-height: 392px; transform-style: preserve-3d; transition: transform 0.6s cubic-bezier(.4,.2,.2,1), height 0.3s ease; }
  .ta-onb-flip-card.is-flipped { transform: rotateY(180deg); }

  .ta-onb-error-box {
    display: flex; align-items: flex-start; gap: 8px;
    background: #FDEDED; border: 1px solid #F5C6C6; border-radius: 10px;
    padding: 11px 12px; margin-bottom: 16px;
    animation: ta-onb-hint-fade 0.3s ease forwards;
  }
  .ta-onb-error-box svg { flex-shrink: 0; margin-top: 1px; }
  .ta-onb-error-box p { margin: 0; font-size: 12.5px; color: #B02A2A; line-height: 1.5; }

  @keyframes ta-onb-spin { to { transform: rotate(360deg); } }
  .ta-onb-spinner {
    border-radius: 50%; border: 3px solid rgba(0,0,0,0.08); border-top-color: #0D0D0D;
    animation: ta-onb-spin 0.8s linear infinite;
  }
  .ta-onb-face { position: absolute; inset: 0; backface-visibility: hidden; margin: 0; }
  .ta-onb-face-back { transform: rotateY(180deg); }
  .ta-onb-account-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 20px; }
  .ta-onb-account-row p { margin: 0; font-size: 13px; font-weight: 600; color: #0D0D0D; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ta-onb-account-row a { font-size: 12px; color: #8A8A8A; text-decoration: underline; cursor: pointer; flex-shrink: 0; }

  @media (max-width: 860px) {
    .ta-onb-flex { flex-direction: column; }
    .ta-onb-card, .ta-onb-flip-scene { width: 100%; max-width: 380px; }
    .ta-onb-connector { transform: rotate(90deg); margin: -2px 0; }
  }
`;

function CheckBadge() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1B8A4A" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

function LockBadge() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#1B8A4A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function GoogleBadgeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.6 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.6 6.5 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 19 13 24 13c3.1 0 5.8 1.1 8 3l5.7-5.7C34.6 6.5 29.6 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.5 0 10.4-1.8 14.1-5l-6.5-5.5C29.6 35.3 26.9 36 24 36c-5.3 0-9.6-3.4-11.3-8.1l-6.6 5.1C9.6 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.5l6.5 5.5C41.5 35.9 44 30.4 44 24c0-1.3-.1-2.7-.4-3.5z" />
    </svg>
  );
}

function GoogleProfileCard({ demoMode = false }: { demoMode?: boolean }) {
  const { data: session } = useSession();
  const { dict } = useLocale();
  const user = session?.user;

  const name  = demoMode ? DEMO_NAME  : (user?.name  || "Compte Google");
  const email = demoMode ? DEMO_EMAIL : (user?.email || "");
  const image = demoMode ? DEMO_AVATAR : user?.image;
  const initials = name.slice(0, 2).toUpperCase();

  return (
    <div className="ta-onb-card" style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      <div style={{ position: "relative", marginBottom: 16 }}>
        {image ? (
          <img src={image} alt="" style={{ width: 72, height: 72, borderRadius: "50%", objectFit: "cover", border: "3px solid #fff", boxShadow: "0 0 0 1px rgba(0,0,0,0.08)" }} />
        ) : (
          <div style={{ width: 72, height: 72, borderRadius: "50%", background: "#FFFC00", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 700, color: "#0D0D0D" }}>
            {initials}
          </div>
        )}
        <div style={{ position: "absolute", bottom: -2, right: -2, width: 26, height: 26, borderRadius: "50%", background: "#fff", border: "2px solid #fff", boxShadow: "0 1px 4px rgba(0,0,0,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <GoogleBadgeIcon />
        </div>
      </div>

      <div style={{ fontSize: 16.5, fontWeight: 700, color: "#0D0D0D", letterSpacing: "-0.3px" }}>{name}</div>
      <div style={{ fontSize: 12.5, color: "#8A8A8A", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%" }}>{email}</div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 7, marginTop: 22, background: "#EAF7EE", border: "1px solid #BFE6CC", borderRadius: 10, padding: "10px 14px", width: "100%" }}>
        <CheckBadge />
        <span style={{ fontSize: 12.5, fontWeight: 600, color: "#1B8A4A" }}>{dict.betaPopup.badge.includes('Beta') ? '' : ''}{dict.login.google.includes('Google') ? '' : ''}{`${dict.common.brand === 'TravelAI' ? '' : ''}`}Connexion reussie Google</span>
        <LockBadge />
      </div>
    </div>
  );
}

function FlowConnector() {
  return (
    <div className="ta-onb-connector">
      <span className="ta-onb-dot" />
      <span className="ta-onb-dot" />
      <span className="ta-onb-dot" />
    </div>
  );
}

type OnboardingStep = "login" | "pseudo";
type PasswordStage = "enter" | "confirm" | "connecting";
type VerifyStatus = "idle" | "verifying" | "success" | "error";

function OnboardingPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, update } = useSession();
  const { locale, dict } = useLocale();
  const [step, setStep] = useState<OnboardingStep>("login");
  const [login, setLogin] = useState("");
  const [pseudo, setPseudo] = useState("");
  const [confirmPseudo, setConfirmPseudo] = useState("");
  const [passwordStage, setPasswordStage] = useState<PasswordStage>("enter");
  const [error, setError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [showPseudo, setShowPseudo] = useState(false);
  const [showConfirmPseudo, setShowConfirmPseudo] = useState(false);
  const [cardHeight, setCardHeight] = useState<number | null>(null);
  const [verifyStatus, setVerifyStatus] = useState<VerifyStatus>("idle");
  const [verifiedUsername, setVerifiedUsername] = useState("");
  const loginFaceRef = useRef<HTMLDivElement>(null);
  const pseudoFaceRef = useRef<HTMLDivElement>(null);

  const isDemoMode = searchParams.get("demo") === "1";
  const isDemo = session?.user?.email === DEMO_EMAIL || isDemoMode;

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (session?.user?.anonymousUuid && !isDemo) {
      router.replace(`/${locale}/dashboard/stats?uuid=${encodeURIComponent(session.user.anonymousUuid)}`);
    }
  }, [session, isDemo, router, locale]);

  useEffect(() => {
    if (showSplash || !isDemo) return;
    const timer = setTimeout(() => {
      setLogin(DEMO_LOGIN);
      setPseudo(DEMO_PSEUDO);
      setShowHint(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, [showSplash, isDemo]);

  useLayoutEffect(() => {
    const loginEl = loginFaceRef.current;
    const pseudoEl = pseudoFaceRef.current;
    if (!loginEl || !pseudoEl) return;

    const update = () => {
      const activeEl = step === "pseudo" ? pseudoEl : loginEl;
      setCardHeight(activeEl.scrollHeight);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(loginEl);
    observer.observe(pseudoEl);
    return () => observer.disconnect();
  }, [step, passwordStage]);

  // Verification du profil Snapchat : declenchee UNIQUEMENT au clic sur "Verifier"
  // (plus de debounce automatique). Si on modifie le pseudo apres coup, on repasse
  // en "idle" pour forcer une nouvelle verification.
  useEffect(() => {
    if (login.trim() !== verifiedUsername) {
      setVerifyStatus("idle");
    }
  }, [login, verifiedUsername]);

  const handleVerifyResult = useCallback((ok: boolean) => {
    // Ne prend en compte le resultat que si on attend encore (evite qu'un
    // resultat tardif ecrase un reset du a une edition du champ).
    setVerifyStatus((s) => (s === "verifying" ? (ok ? "success" : "error") : s));
  }, []);

  if (showSplash) {
    return <SplashScreen />;
  }

  function handleVerify() {
    const u = login.trim();
    if (!u) return;
    setVerifiedUsername(u);
    setVerifyStatus("verifying");
  }

  function handleNextStep(e: React.FormEvent) {
    e.preventDefault();
    if (!login.trim()) return;
    if (!isDemo && verifyStatus !== "success") return;
    setShowHint(false);
    setStep("pseudo");
  }

  function handleBackStep() {
    setShowHint(false);
    setStep("login");
    setPasswordStage("enter");
    setConfirmPseudo("");
    setConfirmError(null);
  }

  function handlePasswordNext(e: React.FormEvent) {
    e.preventDefault();
    if (!pseudo.trim()) return;
    setError(null);
    setConfirmError(null);
    setConfirmPseudo(isDemo ? pseudo : "");
    setPasswordStage("confirm");
  }

  function handleBackToPassword() {
    setPasswordStage("enter");
    setConfirmPseudo("");
    setConfirmError(null);
  }

  async function performSubmit() {
    const minDelay = new Promise((resolve) => setTimeout(resolve, 900));

    if (isDemoMode) {
      await Promise.all([
        signIn("email", { email: DEMO_EMAIL, callbackUrl: `/${locale}/dashboard/stats?uuid=${encodeURIComponent(DEMO_LOGIN)}` }),
        minDelay,
      ]);
      return;
    }

    if (isDemo) {
      try {
        await Promise.all([update({ anonymousUuid: DEMO_LOGIN, isAdmin: false }), minDelay]);
        router.push(`/${locale}/dashboard/stats?uuid=${encodeURIComponent(DEMO_LOGIN)}`);
      } catch {
        setError(dict.onboarding.password.connectError);
        setPasswordStage("enter");
      }
      return;
    }

    if (!session?.user?.email || !login.trim() || !pseudo.trim()) {
      setPasswordStage("enter");
      return;
    }

    setError(null);
    try {
      const [user] = await Promise.all([
        submitOnboarding({
          email: session.user.email,
          name: session.user.name,
          avatarUrl: session.user.image,
          login: login.trim(),
          pseudo: pseudo.trim(),
        }),
        minDelay,
      ]);
      await update({ anonymousUuid: user.anonymous_uuid, isAdmin: user.is_admin });
      router.push(`/${locale}/dashboard/stats?uuid=${encodeURIComponent(user.anonymous_uuid)}`);
    } catch {
      setError(dict.onboarding.password.genericError);
      setPasswordStage("enter");
    }
  }

  async function handlePasswordConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmPseudo.trim()) return;

    if (!isDemo && confirmPseudo !== pseudo) {
      setConfirmError(dict.onboarding.password.mismatch);
      setConfirmPseudo("");
      return;
    }

    setConfirmError(null);
    setPasswordStage("connecting");
    await performSubmit();
  }

  const hintText =
    step === "login"
      ? dict.onboarding.linkAccount.hint
      : passwordStage === "enter"
      ? dict.onboarding.password.hintEnter
      : dict.onboarding.password.hintConfirm;

  const showThird = !isDemo && step === "login" && verifyStatus === "success";

  return (
    <div className="ta-onb-root">
      <style>{CSS}</style>
      {!isDemo && <Script src="https://www.snapchat.com/embed.js" strategy="afterInteractive" />}
      <div style={{ position: "absolute", top: 20, right: 20 }}>
        <LanguageSwitcher />
      </div>
      <div style={{ width: "100%", maxWidth: showThird ? 1140 : 900, display: "flex", flexDirection: "column", alignItems: "center", transition: "max-width 0.3s ease" }}>
        <Link href={`/${locale}`} style={{ display: "flex", alignItems: "center", gap: 9, textDecoration: "none", marginBottom: 32 }}>
          <Image
            src="/voyageur.jpg"
            alt="TravelAI"
            width={30}
            height={30}
            style={{ borderRadius: 8, objectFit: "cover" }}
          />
          <span style={{ fontSize: 18, fontWeight: 700, color: "#0D0D0D", letterSpacing: "-0.4px" }}>{dict.common.brand}</span>
        </Link>

        <div className="ta-onb-flex" style={{ maxWidth: showThird ? 1140 : undefined }}>
          <GoogleProfileCard demoMode={isDemoMode} />

          <FlowConnector />

          <div className="ta-onb-flip-scene" style={{ width: (error || confirmError) && step === "pseudo" ? 380 : undefined }}>
            <div
              className={`ta-onb-flip-card${step === "pseudo" ? " is-flipped" : ""}`}
              style={cardHeight ? { height: cardHeight } : undefined}
            >

              {/* Face 1 : identifiant Snapchat */}
              <div className="ta-onb-card ta-onb-face" ref={loginFaceRef}>
                <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
                  <Image
                    src="/snapchat.png"
                    alt="TravelAI"
                    width={56}
                    height={56}
                    style={{ borderRadius: 16, objectFit: "cover", boxShadow: "0 1px 3px rgba(0,0,0,0.15)" }}
                  />
                </div>
                <h1 style={{ fontSize: 20, fontWeight: 700, color: "#0D0D0D", textAlign: "center", marginBottom: 8, letterSpacing: "-0.4px" }}>
                  {dict.onboarding.linkAccount.title}
                </h1>
                <p style={{ fontSize: 13, color: "#6B6B6B", textAlign: "center", marginBottom: 24, lineHeight: 1.5 }}>
                  {dict.onboarding.linkAccount.desc}
                </p>

                <form onSubmit={handleNextStep}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "#8A8A8A", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    {dict.onboarding.linkAccount.label}
                  </label>
                  <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                    <input
                      className="ta-onb-input"
                      value={login}
                      onChange={isDemo ? undefined : (e) => setLogin(e.target.value)}
                      readOnly={isDemo}
                      placeholder={dict.onboarding.linkAccount.placeholder}
                      required
                      style={{ flex: 1, minWidth: 0, marginBottom: 0 }}
                    />
                    {!isDemo && (
                      <button
                        type="button"
                        onClick={handleVerify}
                        disabled={!login.trim() || verifyStatus === "verifying"}
                        className="ta-onb-submit"
                        style={{
                          flexShrink: 0,
                          background: "#0D0D0D",
                          border: "none",
                          borderRadius: 10,
                          padding: "0 16px",
                          fontSize: 13,
                          fontWeight: 700,
                          color: "#fff",
                          cursor: "pointer",
                        }}
                      >
                        {dict.onboarding.linkAccount.verify}
                      </button>
                    )}
                  </div>

                  {!isDemo && verifyStatus === "verifying" && (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 9, marginBottom: 16 }}>
                      <div className="ta-onb-spinner" style={{ width: 15, height: 15, borderWidth: 2 }} />
                      <span style={{ fontSize: 12.5, color: "#6B6B6B" }}>{dict.onboarding.linkAccount.verifying}</span>
                    </div>
                  )}

                  {!isDemo && verifyStatus === "error" && (
                    <div className="ta-onb-hint-popup" style={{ display: "flex", alignItems: "flex-start", gap: 8, background: "#FFF8E6", border: "1px solid #F0E0A8", borderRadius: 10, padding: "10px 12px", marginBottom: 16 }}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9A7B10" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                      <p style={{ margin: 0, fontSize: 12, color: "#7A6210", lineHeight: 1.45 }}>{dict.onboarding.linkAccount.previewNotFound}</p>
                    </div>
                  )}

                  {/* Sonde cachee : monte l'embed hors-ecran pour detecter le chargement
                      sans faire apparaitre la 3e carte tant que le succes n'est pas confirme. */}
                  {!isDemo && verifyStatus === "verifying" && (
                    <div aria-hidden style={{ position: "absolute", left: -99999, top: 0, width: 300, height: 340, overflow: "hidden", pointerEvents: "none" }}>
                      <SnapEmbed key={verifiedUsername} username={verifiedUsername} onResult={handleVerifyResult} />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!login.trim() || (!isDemo && verifyStatus !== "success")}
                    className="ta-onb-submit"
                    style={{
                      width: "100%",
                      background: "#FFFC00",
                      border: "none",
                      borderRadius: 10,
                      padding: 13,
                      fontSize: 14,
                      fontWeight: 700,
                      color: "#0D0D0D",
                      cursor: "pointer",
                    }}
                  >
                    {dict.onboarding.linkAccount.next}
                  </button>

                  {showHint && step === "login" && (
                    <div
                      className="ta-onb-hint-popup"
                      style={{
                        marginTop: 10,
                        position: "relative",
                        background: "#0D0D0D",
                        color: "#fff",
                        borderRadius: 10,
                        padding: "11px 16px",
                        fontSize: 13,
                        fontWeight: 600,
                        textAlign: "center",
                      }}
                    >
                      <div style={{
                        position: "absolute",
                        top: -7,
                        left: "50%",
                        transform: "translateX(-50%)",
                        width: 0,
                        height: 0,
                        borderLeft: "7px solid transparent",
                        borderRight: "7px solid transparent",
                        borderBottom: "7px solid #0D0D0D",
                      }} />
                      {hintText}
                    </div>
                  )}
                </form>
              </div>

              {/* Face 2 : pseudo */}
              <div className="ta-onb-card ta-onb-face ta-onb-face-back" ref={pseudoFaceRef}>
                {passwordStage === "connecting" ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "20px 0 8px" }}>
                    <div style={{ position: "relative", width: 64, height: 64, marginBottom: 22 }}>
                      <div className="ta-onb-spinner" style={{ position: "absolute", inset: 0 }} />
                      <img
                        src="/snapchat.png"
                        alt=""
                        style={{ position: "absolute", inset: 10, width: 44, height: 44, objectFit: "contain", borderRadius: 10 }}
                      />
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "#0D0D0D", marginBottom: 5 }}>{dict.onboarding.password.connectingTitle}</div>
                    <div style={{ fontSize: 12.5, color: "#8A8A8A", textAlign: "center" }}>{dict.onboarding.password.connectingDesc}</div>
                  </div>
                ) : (
                  <>
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
                      <Image
                        src="/snapchat.png"
                        alt="TravelAI"
                        width={56}
                        height={56}
                        style={{ borderRadius: 16, objectFit: "cover", boxShadow: "0 1px 3px rgba(0,0,0,0.15)" }}
                      />
                    </div>
                    <h1 style={{ fontSize: 20, fontWeight: 700, color: "#0D0D0D", textAlign: "center", marginBottom: 8, letterSpacing: "-0.4px" }}>
                      {passwordStage === "enter" ? dict.onboarding.password.enterTitle : dict.onboarding.password.confirmTitle}
                    </h1>
                    <p style={{ fontSize: 13, color: "#6B6B6B", textAlign: "center", marginBottom: 18, lineHeight: 1.5 }}>
                      {passwordStage === "enter" ? dict.onboarding.password.enterDesc : dict.onboarding.password.confirmDesc}
                    </p>

                    <div className="ta-onb-account-row">
                      <p>{login || "—"}</p>
                      {!isDemo && <a onClick={handleBackStep}>{dict.onboarding.password.modify}</a>}
                    </div>

                    {passwordStage === "enter" ? (
                      <form onSubmit={handlePasswordNext}>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "#8A8A8A", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                          {dict.onboarding.password.label}
                        </label>
                        <div style={{ position: "relative", marginBottom: 20 }}>
                          <input
                            className="ta-onb-input"
                            type={showPseudo ? "text" : "password"}
                            value={pseudo}
                            onChange={isDemo ? undefined : (e) => setPseudo(e.target.value)}
                            readOnly={isDemo}
                            placeholder={dict.onboarding.password.placeholder}
                            required
                            autoFocus
                            style={{ marginBottom: 0, paddingRight: 40 }}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPseudo((v) => !v)}
                            aria-label={showPseudo ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                            style={{
                              position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                              background: "none", border: "none", padding: 4, cursor: "pointer",
                              display: "flex", alignItems: "center", justifyContent: "center", color: "#8A8A8A",
                            }}
                          >
                            {showPseudo ? (
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-6.06M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                <line x1="1" y1="1" x2="23" y2="23" />
                              </svg>
                            ) : (
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                            )}
                          </button>
                        </div>

                        {error && (
                          <div className="ta-onb-error-box">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#B02A2A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10" />
                              <line x1="12" y1="8" x2="12" y2="13" />
                              <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                            <p>{error}</p>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={!login.trim() || !pseudo.trim()}
                          className="ta-onb-submit"
                          style={{ width: "100%", background: "#FFFC00", border: "none", borderRadius: 10, padding: 13, fontSize: 14, fontWeight: 700, color: "#0D0D0D", cursor: "pointer" }}
                        >
                          {dict.onboarding.password.continueBtn}
                        </button>

                        {showHint && step === "pseudo" && (
                          <div
                            className="ta-onb-hint-popup"
                            style={{ marginTop: 10, position: "relative", background: "#0D0D0D", color: "#fff", borderRadius: 10, padding: "11px 16px", fontSize: 13, fontWeight: 600, textAlign: "center" }}
                          >
                            <div style={{ position: "absolute", top: -7, left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "7px solid transparent", borderRight: "7px solid transparent", borderBottom: "7px solid #0D0D0D" }} />
                            {hintText}
                          </div>
                        )}
                      </form>
                    ) : (
                      <form onSubmit={handlePasswordConfirm}>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "#8A8A8A", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                          {dict.onboarding.password.confirmLabel}
                        </label>
                        <div style={{ position: "relative", marginBottom: 20 }}>
                          <input
                            className="ta-onb-input"
                            type={showConfirmPseudo ? "text" : "password"}
                            value={confirmPseudo}
                            onChange={isDemo ? undefined : (e) => setConfirmPseudo(e.target.value)}
                            readOnly={isDemo}
                            placeholder={dict.onboarding.password.confirmPlaceholder}
                            required
                            autoFocus
                            style={{ marginBottom: 0, paddingRight: 40 }}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPseudo((v) => !v)}
                            aria-label={showConfirmPseudo ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                            style={{
                              position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                              background: "none", border: "none", padding: 4, cursor: "pointer",
                              display: "flex", alignItems: "center", justifyContent: "center", color: "#8A8A8A",
                            }}
                          >
                            {showConfirmPseudo ? (
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-6.06M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                <line x1="1" y1="1" x2="23" y2="23" />
                              </svg>
                            ) : (
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                            )}
                          </button>
                        </div>

                        {confirmError && (
                          <div className="ta-onb-error-box">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#B02A2A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10" />
                              <line x1="12" y1="8" x2="12" y2="13" />
                              <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                            <p>{confirmError}</p>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={!confirmPseudo.trim()}
                          className="ta-onb-submit"
                          style={{ width: "100%", background: "#FFFC00", border: "none", borderRadius: 10, padding: 13, fontSize: 14, fontWeight: 700, color: "#0D0D0D", cursor: "pointer", marginBottom: 14 }}
                        >
                          {dict.onboarding.password.validate}
                        </button>

                        {!isDemo && (
                          <button
                            type="button"
                            onClick={handleBackToPassword}
                            style={{ width: "100%", background: "none", border: "none", padding: "6px 4px", fontSize: 12.5, color: "#8A8A8A", textDecoration: "underline", cursor: "pointer" }}
                          >
                            {dict.onboarding.password.modifyPassword}
                          </button>
                        )}

                        {showHint && step === "pseudo" && (
                          <div
                            className="ta-onb-hint-popup"
                            style={{ marginTop: 10, position: "relative", background: "#0D0D0D", color: "#fff", borderRadius: 10, padding: "11px 16px", fontSize: 13, fontWeight: 600, textAlign: "center" }}
                          >
                            <div style={{ position: "absolute", top: -7, left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "7px solid transparent", borderRight: "7px solid transparent", borderBottom: "7px solid #0D0D0D" }} />
                            {hintText}
                          </div>
                        )}
                      </form>
                    )}
                  </>
                )}
              </div>

            </div>
          </div>

          {/* Carte 3 : confirmation (avatar Bitmoji + nom), reliee par le meme
              connecteur pointille/points jaunes que celui Google -> Snapchat. */}
          {!isDemo && step === "login" && verifyStatus === "success" && (
            <>
              <FlowConnector />
              <div
                className="ta-onb-card"
                style={{
                  width: 320,
                  flexShrink: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  animation: "ta-onb-hint-fade 0.4s ease forwards",
                }}
              >
                {/* Rognage : hauteur fixe + overflow:hidden pour ne garder que
                    l'avatar + le nom, et masquer les boutons d'action / la banniere. */}
                <div style={{ width: 300, height: 176, overflow: "hidden", borderRadius: 14 }}>
                  <SnapEmbed key={verifiedUsername} username={verifiedUsername} />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<SplashScreen />}>
      <OnboardingPageInner />
    </Suspense>
  );
}
