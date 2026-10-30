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
      // Il logo serve per l'altezza: finché non è misurabile non si può centrare nulla.
      if (!logo.complete || !logo.naturalWidth || !logo.naturalHeight) return;

      const lines = Array.from(element.querySelectorAll<HTMLElement>(".text-3d"));
      lines.forEach((line) => line.style.removeProperty("font-size"));
      element.style.setProperty("--brand-shift", "0px");

      const aspect = logo.naturalWidth / logo.naturalHeight;

      // Misura la geometria corrente del blocco di testo.
      const measure = () => {
        const copyBox = element.getBoundingClientRect();
        const containerBox = container.getBoundingClientRect();
        const rects = lines.map((line) => line.getBoundingClientRect());
        const leftMost = Math.min(...rects.map((r) => r.left)) - containerBox.left;
        const rightMost = Math.max(...rects.map((r) => r.right)) - containerBox.left;
        return {
          containerBox,
          leftMost,
          rightMost,
          textCenter: (leftMost + rightMost) / 2,
          textWidth: rightMost - leftMost,
          copyHeight: copyBox.height,
        };
      };

      let m = measure();

      // Risolutore congiunto: icona (alta esattamente come il testo), testo e
      // centratura si equilibrano insieme. Il testo è SEMPRE centrato tra il bordo
      // sinistro dello schermo e il lato sinistro dell'icona; se lo spazio non
      // basta, il testo si riduce finché la centratura è possibile.
      for (let guard = 0; guard < 9; guard += 1) {
        const heightFit = m.copyHeight * aspect;

        // Larghezza dell'icona: piena altezza del testo, ma senza rubare spazio
        // al testo (restano EDGE + 2 GAP di margini garantiti).
        let width = heightFit;
        let rightPad = 0;
        for (let pass = 0; pass < 5; pass += 1) {
          rightPad = Math.max((m.containerBox.height - width / aspect) / 2, 0);
          const available = m.containerBox.width - rightPad - EDGE - 2 * GAP - m.textWidth;
          width = Math.min(heightFit, Math.max(available, 0));
        }
        rightPad = Math.max((m.containerBox.height - width / aspect) / 2, 0);
        const medalLeft = m.containerBox.width - rightPad - width;
        const space = medalLeft - GAP - EDGE;

        if (m.textWidth <= space - 1 || guard === 8) {
          // La centratura, per costruzione, sta dentro i limiti; i morsetti sono
          // solo una rete di sicurezza (testo non oltre il bordo, non sull'icona).
          const maxShift = Math.max(m.leftMost - EDGE, 0);
          const minShift = m.rightMost - (medalLeft - GAP);
          const shift = Math.max(Math.min(m.textCenter - (EDGE + medalLeft - GAP) / 2, maxShift), minShift);
          if (!isFinite(width) || width < MIN_MEDAL) {
            const fallbackPad = Math.max((m.containerBox.height - MIN_MEDAL / aspect) / 2, 0);
            const fallbackLeft = m.containerBox.width - fallbackPad - MIN_MEDAL;
            const fallbackShift = Math.max(
              Math.min(m.textCenter - (EDGE + fallbackLeft - GAP) / 2, Math.max(m.leftMost - EDGE, 0)),
              m.rightMost - (fallbackLeft - GAP),
            );
            logo.style.display = "block";
            logo.style.width = `${MIN_MEDAL}px`;
            logo.style.right = `${fallbackPad}px`;
            element.style.setProperty("--brand-shift", `${isFinite(fallbackShift) ? fallbackShift : 0}px`);
            return;
          }
          logo.style.display = "block";
          logo.style.width = `${width}px`;
          logo.style.right = `${rightPad}px`;
          element.style.setProperty("--brand-shift", `${shift}px`);
          return;
        }

        // Non entra centrato: si riduce il testo esattamente quanto serve e si
        // ricalcola icona e centratura con le nuove misure.
        const target = Math.max(space - 2 * GAP, 40);
        const ratio = target / m.textWidth;
        lines.forEach((line) => {
          const size = parseFloat(getComputedStyle(line).fontSize);
          line.style.fontSize = `${Math.max(size * ratio, 10)}px`;
        });
        m = measure();
      }
    };

    // Ricalcolo automatico su ogni relayout: resize, rotazione, immagini e
    // soprattutto il caricamento dei caratteri web (che cambia solo la larghezza).
    let frame = 0;
    const refit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    const observer = new ResizeObserver(refit);
    observer.observe(element);
    observer.observe(container);
    logo.addEventListener("load", refit);
    document.fonts?.addEventListener("loadingdone", refit);
    document.fonts?.ready.then(refit).catch(() => {});
    fit();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      logo.removeEventListener("load", refit);
      document.fonts?.removeEventListener("loadingdone", refit);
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
