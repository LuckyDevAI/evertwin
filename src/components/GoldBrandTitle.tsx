import { useLanguage } from "@/hooks/useLanguage";
import { useLayoutEffect, useRef } from "react";

type BrandCopy = { title: string; subtitle: string; claim: string };

const BRAND_COPY: Record<string, BrandCopy> = {
  it: { title: "GEMELLO AI", subtitle: "LA TUA AI SEI TU", claim: "VIVREMO PER SEMPRE" },
  en: { title: "GEMELLO AI", subtitle: "YOUR AI IS YOU", claim: "WE WILL LIVE FOREVER" },
  es: { title: "GEMELLO AI", subtitle: "TU IA ERES TÚ", claim: "VIVIREMOS PARA SIEMPRE" },
  fr: { title: "GEMELLO AI", subtitle: "TON IA, C'EST TOI", claim: "NOUS VIVRONS POUR TOUJOURS" },
  de: { title: "GEMELLO AI", subtitle: "DEINE KI BIST DU", claim: "WIR WERDEN EWIG LEBEN" },
  pt: { title: "GEMELLO AI", subtitle: "A TUA IA ÉS TU", claim: "VIVEREMOS PARA SEMPRE" },
  nl: { title: "GEMELLO AI", subtitle: "JOUW AI BEN JIJ", claim: "WE ZULLEN VOOR ALTIJD LEVEN" },
  pl: { title: "GEMELLO AI", subtitle: "TWOJA SI TO TY", claim: "BĘDZIEMY ŻYĆ WIECZNIE" },
  sv: { title: "GEMELLO AI", subtitle: "DIN AI ÄR DU", claim: "VI SKA LEVA FÖR ALLTID" },
  da: { title: "GEMELLO AI", subtitle: "DIN AI ER DIG", claim: "VI VIL LEVE FOR EVIGT" },
  no: { title: "GEMELLO AI", subtitle: "DIN KI ER DEG", claim: "VI SKAL LEVE FOR ALLTID" },
  fi: { title: "GEMELLO AI", subtitle: "TEKOÄLYSI OLET SINÄ", claim: "ELÄMME IKUISESTI" },
};

export const GeminiSymbol = () => (
  <svg id="gemini-3d-symbol" className="gemini-3d-symbol" viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="gemGold" gradientUnits="userSpaceOnUse" x1="32" y1="4" x2="32" y2="60">
        <stop offset="0%" stopColor="#FFF4D0" />
        <stop offset="40%" stopColor="#E5BA6C" />
        <stop offset="75%" stopColor="#B37D28" />
        <stop offset="100%" stopColor="#7B5012" />
      </linearGradient>
    </defs>
    <g fill="none" stroke="url(#gemGold)" strokeWidth="7" strokeLinecap="round">
      <path d="M8 10 Q32 20 56 10" />
      <path d="M8 54 Q32 44 56 54" />
      <path d="M22 17 V47" />
      <path d="M42 17 V47" />
    </g>
  </svg>
);

const GoldBrandTitle = () => {
  const { currentLanguage } = useLanguage();
  const lang = String(currentLanguage).split("-")[0];
  const copy = BRAND_COPY[lang] ?? BRAND_COPY.en;
  const title = copy.title.replace("♊", "").trim();
  const copyRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = copyRef.current;
    if (!element) return;
    const fit = () => {
      const lines = Array.from(element.querySelectorAll<HTMLElement>(".text-3d"));
      lines.forEach((line) => line.style.removeProperty("font-size"));
      const widest = Math.max(...lines.map((line) => line.scrollWidth));
      const available = element.clientWidth;
      if (widest <= available || available <= 0) return;
      const ratio = (available / widest) * 0.98;
      lines.forEach((line) => {
        const size = parseFloat(getComputedStyle(line).fontSize);
        line.style.fontSize = `${size * ratio}px`;
      });
    };
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    fit();
    return () => observer.disconnect();
  }, [title, copy.subtitle, copy.claim]);

  return (
    <div className="brand-container">
      <div className="brand-copy" ref={copyRef}>
        <svg className="brand-crown" viewBox="0 0 140 88" aria-hidden="true">
          <path fill="currentColor" fillRule="evenodd" d="M70 2 62 20C51 18 48 33 61 36L61 42C52 49 43 48 38 40L43 32 33 26 28 39 15 35 8 28 0 32 12 43 24 80Q70 65 116 80L128 43 140 32 132 28 125 35 112 39 107 26 97 32 102 40C97 48 88 49 79 42L79 36C92 33 89 18 78 20ZM70 51 66 57 70 64 74 57ZM45 56 43 61 46 63ZM95 56 94 63 97 61Z" />
        </svg>
        <p id="app-title" aria-label={copy.title}>
          <span className="text-3d style-luxury-gold title-size" data-text={title}>{title}</span>
          
        </p>
        <p className="text-3d style-luxury-gold sub-size" id="app-subtitle" data-text={copy.subtitle}>{copy.subtitle}</p>
        <p className="text-3d style-luxury-gold claim-size" id="app-claim" data-text={copy.claim}>{copy.claim}</p>
      </div>
    </div>
  );
};

export default GoldBrandTitle;
