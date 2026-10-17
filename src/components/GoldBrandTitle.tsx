import { useLanguage } from "@/hooks/useLanguage";

type BrandCopy = { title: string; subtitle: string; claim: string };

const BRAND_COPY: Record<string, BrandCopy> = {
  it: { title: "GEMELLO ♊", subtitle: "LA TUA AI SEI TU", claim: "VIVREMO PER SEMPRE" },
  en: { title: "GEMELLO ♊", subtitle: "YOUR AI IS YOU", claim: "WE WILL LIVE FOREVER" },
  es: { title: "GEMELLO ♊", subtitle: "TU IA ERES TÚ", claim: "VIVIREMOS PARA SIEMPRE" },
  fr: { title: "GEMELLO ♊", subtitle: "TON IA, C'EST TOI", claim: "NOUS VIVRONS POUR TOUJOURS" },
  de: { title: "GEMELLO ♊", subtitle: "DEINE KI BIST DU", claim: "WIR WERDEN EWIG LEBEN" },
  pt: { title: "GEMELLO ♊", subtitle: "A TUA IA ÉS TU", claim: "VIVEREMOS PARA SEMPRE" },
  nl: { title: "GEMELLO ♊", subtitle: "JOUW AI BEN JIJ", claim: "WE ZULLEN VOOR ALTIJD LEVEN" },
  pl: { title: "GEMELLO ♊", subtitle: "TWOJA SI TO TY", claim: "BĘDZIEMY ŻYĆ WIECZNIE" },
  sv: { title: "GEMELLO ♊", subtitle: "DIN AI ÄR DU", claim: "VI SKA LEVA FÖR ALLTID" },
  da: { title: "GEMELLO ♊", subtitle: "DIN AI ER DIG", claim: "VI VIL LEVE FOR EVIGT" },
  no: { title: "GEMELLO ♊", subtitle: "DIN KI ER DEG", claim: "VI SKAL LEVE FOR ALLTID" },
  fi: { title: "GEMELLO ♊", subtitle: "TEKOÄLYSI OLET SINÄ", claim: "ELÄMME IKUISESTI" },
};

const GoldBrandTitle = () => {
  const { currentLanguage } = useLanguage();
  const lang = String(currentLanguage).split("-")[0];
  const copy = BRAND_COPY[lang] ?? BRAND_COPY.en;

  return (
    <div className="brand-container">
      <p className="gold-title-3d" id="app-title">{copy.title}</p>
      <p className="gold-subtitle-3d" id="app-subtitle">{copy.subtitle}</p>
      <p className="gold-subtitle-3d" id="app-claim">{copy.claim}</p>
    </div>
  );
};

export default GoldBrandTitle;
