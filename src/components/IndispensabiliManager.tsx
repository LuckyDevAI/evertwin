import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Search, ExternalLink, Star, Monitor, Shield, FileText, Image, MessageCircle,
  Video, Music, Code, Globe, Cpu, Download, Zap, Briefcase, Wrench
} from "lucide-react";

interface AppItem {
  name: string;
  description: string;
  url: string;
  icon: string;
  platform: ("windows" | "mac" | "web" | "linux")[];
  free: boolean;
}

interface Category {
  id: string;
  label: string;
  icon: React.ElementType;
  apps: AppItem[];
}

const CATEGORIES: Category[] = [
  {
    id: "browser",
    label: "Browser",
    icon: Globe,
    apps: [
      { name: "Google Chrome", description: "Il browser più diffuso al mondo, veloce e con migliaia di estensioni", url: "https://www.google.com/chrome/", icon: "🌐", platform: ["windows", "mac", "linux"], free: true },
      { name: "Mozilla Firefox", description: "Browser open source veloce e rispettoso della privacy", url: "https://www.mozilla.org/firefox/", icon: "🦊", platform: ["windows", "mac", "linux"], free: true },
      { name: "Brave", description: "Browser con blocco ads e tracker integrato, basato su Chromium", url: "https://brave.com/", icon: "🦁", platform: ["windows", "mac", "linux"], free: true },
      { name: "Microsoft Edge", description: "Browser moderno di Microsoft con funzioni AI integrate", url: "https://www.microsoft.com/edge", icon: "🔵", platform: ["windows", "mac"], free: true },
    ],
  },
  {
    id: "security",
    label: "Sicurezza",
    icon: Shield,
    apps: [
      { name: "Bitwarden", description: "Password manager open source, sicuro e gratuito", url: "https://bitwarden.com/", icon: "🔐", platform: ["windows", "mac", "linux", "web"], free: true },
      { name: "Malwarebytes", description: "Anti-malware potente per protezione in tempo reale", url: "https://www.malwarebytes.com/", icon: "🛡️", platform: ["windows", "mac"], free: true },
      { name: "ProtonVPN", description: "VPN gratuita e sicura, senza limiti di dati", url: "https://protonvpn.com/", icon: "🔒", platform: ["windows", "mac", "linux"], free: true },
      { name: "VeraCrypt", description: "Crittografia disco open source per proteggere i tuoi file", url: "https://veracrypt.fr/", icon: "🗝️", platform: ["windows", "mac", "linux"], free: true },
    ],
  },
  {
    id: "productivity",
    label: "Produttività",
    icon: Briefcase,
    apps: [
      { name: "LibreOffice", description: "Suite office completa e gratuita, compatibile con Microsoft Office", url: "https://www.libreoffice.org/", icon: "📄", platform: ["windows", "mac", "linux"], free: true },
      { name: "Notion", description: "Workspace all-in-one per note, progetti e database", url: "https://www.notion.so/", icon: "📝", platform: ["windows", "mac", "web"], free: true },
      { name: "Obsidian", description: "Editor markdown avanzato per knowledge base personale", url: "https://obsidian.md/", icon: "💎", platform: ["windows", "mac", "linux"], free: true },
      { name: "Todoist", description: "Task manager intuitivo per organizzare la tua vita", url: "https://todoist.com/", icon: "✅", platform: ["windows", "mac", "web"], free: true },
    ],
  },
  {
    id: "media",
    label: "Media & Video",
    icon: Video,
    apps: [
      { name: "VLC Media Player", description: "Lettore multimediale universale che riproduce qualsiasi formato", url: "https://www.videolan.org/vlc/", icon: "🎬", platform: ["windows", "mac", "linux"], free: true },
      { name: "OBS Studio", description: "Software professionale per streaming e registrazione video", url: "https://obsproject.com/", icon: "📹", platform: ["windows", "mac", "linux"], free: true },
      { name: "HandBrake", description: "Convertitore video open source per qualsiasi formato", url: "https://handbrake.fr/", icon: "🎞️", platform: ["windows", "mac", "linux"], free: true },
      { name: "Stremio", description: "Media center per film, serie TV e contenuti in streaming", url: "https://www.stremio.com/", icon: "🍿", platform: ["windows", "mac", "linux"], free: true },
    ],
  },
  {
    id: "audio",
    label: "Audio & Musica",
    icon: Music,
    apps: [
      { name: "Audacity", description: "Editor audio gratuito per registrare, tagliare e mixare", url: "https://www.audacityteam.org/", icon: "🎵", platform: ["windows", "mac", "linux"], free: true },
      { name: "Spotify", description: "Streaming musicale con milioni di brani e podcast", url: "https://www.spotify.com/", icon: "🎧", platform: ["windows", "mac", "web"], free: true },
      { name: "foobar2000", description: "Lettore audio leggero e personalizzabile per audiofili", url: "https://www.foobar2000.org/", icon: "🔊", platform: ["windows"], free: true },
      { name: "MuseScore", description: "Notazione musicale professionale open source", url: "https://musescore.org/", icon: "🎼", platform: ["windows", "mac", "linux"], free: true },
    ],
  },
  {
    id: "graphics",
    label: "Grafica & Design",
    icon: Image,
    apps: [
      { name: "GIMP", description: "Editor di immagini professionale open source, alternativa a Photoshop", url: "https://www.gimp.org/", icon: "🎨", platform: ["windows", "mac", "linux"], free: true },
      { name: "Inkscape", description: "Editor grafica vettoriale, alternativa gratuita a Illustrator", url: "https://inkscape.org/", icon: "✏️", platform: ["windows", "mac", "linux"], free: true },
      { name: "Figma", description: "Design collaborativo per UI/UX, prototipazione e wireframe", url: "https://www.figma.com/", icon: "🖌️", platform: ["windows", "mac", "web"], free: true },
      { name: "Canva", description: "Creazione grafica semplice per social media, presentazioni e poster", url: "https://www.canva.com/", icon: "🎯", platform: ["web"], free: true },
    ],
  },
  {
    id: "communication",
    label: "Comunicazione",
    icon: MessageCircle,
    apps: [
      { name: "Telegram", description: "Messaggistica veloce e sicura con canali, gruppi e bot", url: "https://telegram.org/", icon: "💬", platform: ["windows", "mac", "linux", "web"], free: true },
      { name: "Discord", description: "Chat vocale e testuale per comunità e team di lavoro", url: "https://discord.com/", icon: "🎮", platform: ["windows", "mac", "linux", "web"], free: true },
      { name: "Thunderbird", description: "Client email open source di Mozilla con calendario integrato", url: "https://www.thunderbird.net/", icon: "📧", platform: ["windows", "mac", "linux"], free: true },
      { name: "Signal", description: "Messaggistica crittografata end-to-end per la massima privacy", url: "https://signal.org/", icon: "🔵", platform: ["windows", "mac", "linux"], free: true },
    ],
  },
  {
    id: "dev",
    label: "Sviluppo",
    icon: Code,
    apps: [
      { name: "Visual Studio Code", description: "Editor di codice leggero e potente con migliaia di estensioni", url: "https://code.visualstudio.com/", icon: "💻", platform: ["windows", "mac", "linux"], free: true },
      { name: "Git", description: "Sistema di controllo versione distribuito, standard dell'industria", url: "https://git-scm.com/", icon: "🔀", platform: ["windows", "mac", "linux"], free: true },
      { name: "Docker Desktop", description: "Container per sviluppo, test e deploy di applicazioni", url: "https://www.docker.com/products/docker-desktop/", icon: "🐳", platform: ["windows", "mac", "linux"], free: true },
      { name: "Postman", description: "Piattaforma per testare e documentare API REST", url: "https://www.postman.com/", icon: "📡", platform: ["windows", "mac", "linux"], free: true },
    ],
  },
  {
    id: "utility",
    label: "Utility",
    icon: Wrench,
    apps: [
      { name: "7-Zip", description: "Compressione e decompressione archivi con alto rapporto", url: "https://www.7-zip.org/", icon: "📦", platform: ["windows", "linux"], free: true },
      { name: "Everything", description: "Ricerca file istantanea per Windows, velocissimo", url: "https://www.voidtools.com/", icon: "🔍", platform: ["windows"], free: true },
      { name: "Greenshot", description: "Screenshot e annotazione rapida con editor integrato", url: "https://getgreenshot.org/", icon: "📸", platform: ["windows"], free: true },
      { name: "f.lux", description: "Regola la temperatura colore dello schermo per proteggere gli occhi", url: "https://justgetflux.com/", icon: "🌙", platform: ["windows", "mac", "linux"], free: true },
    ],
  },
  {
    id: "system",
    label: "Sistema",
    icon: Cpu,
    apps: [
      { name: "CCleaner", description: "Pulizia e ottimizzazione del sistema operativo", url: "https://www.ccleaner.com/", icon: "🧹", platform: ["windows", "mac"], free: true },
      { name: "CPU-Z", description: "Informazioni dettagliate su CPU, RAM e scheda madre", url: "https://www.cpuid.com/softwares/cpu-z.html", icon: "🔧", platform: ["windows"], free: true },
      { name: "Rufus", description: "Crea chiavette USB avviabili da ISO in pochi secondi", url: "https://rufus.ie/", icon: "💾", platform: ["windows"], free: true },
      { name: "WinDirStat", description: "Analisi dello spazio disco con visualizzazione grafica", url: "https://windirstat.net/", icon: "📊", platform: ["windows"], free: true },
    ],
  },
];

const PLATFORM_FILTERS = [
  { id: "all", label: "Tutti", icon: "🌍" },
  { id: "windows", label: "Windows", icon: "🪟" },
  { id: "mac", label: "Mac", icon: "🍎" },
  { id: "linux", label: "Linux", icon: "🐧" },
  { id: "web", label: "Web", icon: "🌐" },
];

const IndispensabiliManager = () => {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [platformFilter, setPlatformFilter] = useState("all");

  const filteredCategories = CATEGORIES
    .map((cat) => ({
      ...cat,
      apps: cat.apps.filter((app) => {
        const matchSearch = !search.trim() ||
          app.name.toLowerCase().includes(search.toLowerCase()) ||
          app.description.toLowerCase().includes(search.toLowerCase());
        const matchPlatform = platformFilter === "all" || app.platform.includes(platformFilter as any);
        return matchSearch && matchPlatform;
      }),
    }))
    .filter((cat) => {
      if (selectedCategory !== "all" && cat.id !== selectedCategory) return false;
      return cat.apps.length > 0;
    });

  const totalApps = CATEGORIES.reduce((acc, cat) => acc + cat.apps.length, 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center space-y-1">
        <div className="flex items-center justify-center gap-2">
          <Star className="h-5 w-5 text-yellow-500" />
          <h2 className="text-lg font-display font-bold tracking-tight">Indispensabili</h2>
          <Star className="h-5 w-5 text-yellow-500" />
        </div>
        <p className="text-xs text-muted-foreground">
          {totalApps} software essenziali, gratuiti e sicuri per il tuo PC
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Cerca software..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 h-9 bg-secondary/50 border-border/50"
        />
      </div>

      {/* Platform filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
        {PLATFORM_FILTERS.map((pf) => (
          <button
            key={pf.id}
            onClick={() => setPlatformFilter(pf.id)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-all ${
              platformFilter === pf.id
                ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                : "bg-secondary/60 text-secondary-foreground hover:bg-secondary"
            }`}
          >
            <span>{pf.icon}</span>
            {pf.label}
          </button>
        ))}
      </div>

      {/* Category filter */}
      <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
        <button
          onClick={() => setSelectedCategory("all")}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium whitespace-nowrap transition-all ${
            selectedCategory === "all"
              ? "bg-accent text-accent-foreground"
              : "bg-muted/50 text-muted-foreground hover:bg-muted"
          }`}
        >
          Tutti
        </button>
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? "bg-accent text-accent-foreground"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              }`}
            >
              <Icon className="h-2.5 w-2.5" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Categories & Apps */}
      {filteredCategories.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground text-sm">
          <Search className="h-8 w-8 mx-auto mb-2 opacity-30" />
          Nessun software trovato. Prova una ricerca diversa.
        </div>
      ) : (
        <div className="space-y-5">
          {filteredCategories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div key={cat.id} className="space-y-2">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">{cat.label}</h3>
                  <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4">
                    {cat.apps.length}
                  </Badge>
                </div>

                <div className="grid gap-2">
                  {cat.apps.map((app) => (
                    <a
                      key={app.name}
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start gap-3 p-3 rounded-lg border border-border/50 bg-card/50 hover:bg-accent/50 hover:border-border transition-all group"
                    >
                      <span className="text-2xl flex-shrink-0 mt-0.5">{app.icon}</span>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-semibold group-hover:text-primary transition-colors">
                            {app.name}
                            <ExternalLink className="inline h-3 w-3 ml-1 opacity-0 group-hover:opacity-60 transition-opacity" />
                          </h4>
                          {app.free && (
                            <Badge className="text-[8px] px-1 py-0 h-3.5 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                              FREE
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {app.description}
                        </p>
                        <div className="flex items-center gap-1.5">
                          {app.platform.map((p) => (
                            <span key={p} className="text-[9px] text-muted-foreground bg-muted/80 px-1.5 py-0.5 rounded">
                              {p === "windows" ? "🪟 Win" : p === "mac" ? "🍎 Mac" : p === "linux" ? "🐧 Linux" : "🌐 Web"}
                            </span>
                          ))}
                        </div>
                      </div>
                      <Download className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-1" />
                    </a>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default IndispensabiliManager;
