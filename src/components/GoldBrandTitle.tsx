import { useLanguage } from "@/hooks/useLanguage";
import { useLayoutEffect, useRef } from "react";
import medallionAsset from "@/assets/medallion.webp";

type BrandCopy = { title: string; subtitle: string; claim: string };

const BRAND_COPY: Record<string, BrandCopy> = {
  it: { title: "GEMELLO AI", subtitle: "LA TUA A.I. SEI TU", claim: "VIVREMO PER SEMPRE" },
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
  const containerRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const element = copyRef.current;
    const container = containerRef.current;
    const logo = logoRef.current;
    if (!element || !container || !logo) return;

    // Margine di sicurezza: almeno 16px puliti dai bordi dello schermo su ogni dispositivo.
    const EDGE = 16;
    const GAP = 16; // spazio tra testo e medaglia
    const MIN_MEDAL = 24; // la medaglia resta sempre visibile, mai sotto questa larghezza
    const fit = () => {
      const lines = Array.from(element.querySelectorAll<HTMLElement>(".text-3d"));
      lines.forEach((line) => line.style.removeProperty("font-size"));

      // Misura la geometria naturale del testo partendo da shift zero.
      element.style.setProperty("--brand-shift", "0px");

      const copyBox0 = element.getBoundingClientRect();
      const aspect = logo.naturalWidth / (logo.naturalHeight || 1);

      const clientW = element.clientWidth;
      // Su schermi stretti la medaglia prenota poco spazio (max 12% della larghezza),
      // così il testo resta grande e leggibile.
      const desired = Math.min(copyBox0.height * aspect, 100, Math.max(clientW * 0.12, MIN_MEDAL));

      // Il testo centrato lascia la medaglia a destra: serve spazio da entrambi i lati.
      const target = Math.max(clientW - 2 * desired - 2 * GAP - 2 * EDGE, EDGE * 2);
      let widest = Math.max(...lines.map((line) => line.scrollWidth));
      let guard = 0;
      while (widest > target && guard < 8) {
        const ratio = (target / widest) * 0.98;
        lines.forEach((line) => {
          const size = parseFloat(getComputedStyle(line).fontSize);
          line.style.fontSize = `${Math.max(size * ratio, 10)}px`;
        });
        widest = Math.max(...lines.map((line) => line.scrollWidth));
        guard += 1;
      }

      // Il testo viene centrato nello spazio tra il bordo sinistro e la medaglia,
      // che raggiunge l'altezza esatta del blocco di testo.
      const copyBox = element.getBoundingClientRect();
      const containerBox = container.getBoundingClientRect();
      const heightFit = copyBox.height * aspect;
      const rightMost = Math.max(...lines.map((line) => line.getBoundingClientRect().right)) - containerBox.left;
      const leftMost = Math.min(...lines.map((line) => line.getBoundingClientRect().left)) - containerBox.left;
      const textCenter = (leftMost + rightMost) / 2;

      // La medaglia, il suo margine destro (uguale allo spazio sopra l'icona) e il
      // centro del testo si equilibrano insieme, passaggio dopo passaggio.
      let shift = 0;
      let width = 0;
      let rightPad = 16;
      for (let pass = 0; pass < 5; pass += 1) {
        width = Math.max(Math.min(heightFit, containerBox.width - rightPad - rightMost - GAP + shift), 0);
        const medalH = width / aspect;
        rightPad = Math.max((containerBox.height - medalH) / 2, 0);
        const medalLeft = containerBox.width - rightPad - width;
        const center = (EDGE + medalLeft - GAP) / 2;
        const desiredShift = textCenter - center; // testo translateX(-shift): centro = textCenter - shift
        const noOverlap = rightMost - medalLeft + GAP; // il testo non invade la medaglia
        const edgeGuard = Math.max(leftMost - EDGE, 0); // margine dal bordo sinistro
        shift = Math.max(Math.min(desiredShift, Math.max(edgeGuard, noOverlap)), noOverlap);
      }

      if (!isFinite(width) || width < MIN_MEDAL) {
        logo.style.display = "block";
        logo.style.width = `${MIN_MEDAL}px`;
        logo.style.right = `${Math.max((containerBox.height - MIN_MEDAL / aspect) / 2, 0)}px`;
        return;
      }
      logo.style.display = "block";
      logo.style.width = `${width}px`;
      logo.style.right = `${rightPad}px`;
      element.style.setProperty("--brand-shift", `${shift}px`);
    };

    const observer = new ResizeObserver(fit);
    observer.observe(element);
    observer.observe(container);
    logo.addEventListener("load", fit);
    fit();
    return () => {
      observer.disconnect();
      logo.removeEventListener("load", fit);
    };
  }, [title, copy.subtitle, copy.claim]);

  return (
    <div className="brand-container" ref={containerRef}>
      <div className="brand-copy" ref={copyRef}>
        <p id="app-title" aria-label={copy.title}>
          <span className="text-3d style-luxury-gold title-size" data-text={title}>{title}</span>
        </p>
        <p className="text-3d style-luxury-gold sub-size" id="app-subtitle" data-text={copy.subtitle}>{copy.subtitle}</p>
        <p className="text-3d style-luxury-gold claim-size" id="app-claim" data-text={copy.claim}>{copy.claim}</p>
      </div>
      <img ref={logoRef} className="brand-logo" src={medallionAsset} alt="" aria-hidden="true" />
    </div>
  );
};

export default GoldBrandTitle;
