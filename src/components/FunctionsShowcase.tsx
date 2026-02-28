import {
  MessageCircle, Bot, Crown, CalendarCheck, Scale, CreditCard,
  Phone, Lightbulb, Grid3X3, Bird, Shield, HelpCircle, Camera,
  Briefcase, Globe, CloudSun, Calendar, Music, User, Bell,
  Rocket, RotateCcw, Sword, Users, HardDrive, ShoppingCart,
  BookOpen, Hash, AlarmClock, Palette, Timer, Languages, Video,
  PhoneCall, Mic, TreePine, Images, PawPrint, Headphones, Home,
  UtensilsCrossed, Copy, NotebookPen, Newspaper, Film, GraduationCap,
  FileText, Mail, Library, MapPin, Clapperboard, Tv, BarChart3,
  Dumbbell, CalendarHeart, Heart, Ticket, Plane, Printer, ChevronDown
} from "lucide-react";
import { useState } from "react";

const functions = [
  { icon: <MessageCircle className="h-4 w-4" />, label: "Parla con me" },
  { icon: <Bot className="h-4 w-4" />, label: "3AI in Local" },
  { icon: <Crown className="h-4 w-4" />, label: "Abbonamento" },
  { icon: <CalendarCheck className="h-4 w-4" />, label: "Agenda AI" },
  { icon: <Scale className="h-4 w-4" />, label: "Avvocato AI" },
  { icon: <CreditCard className="h-4 w-4" />, label: "Carte Fedeltà" },
  { icon: <Phone className="h-4 w-4" />, label: "Chiama" },
  { icon: <Lightbulb className="h-4 w-4" />, label: "Consigli" },
  { icon: <Grid3X3 className="h-4 w-4" />, label: "Cruciverba" },
  { icon: <Bird className="h-4 w-4" />, label: "Cucù" },
  { icon: <Shield className="h-4 w-4" />, label: "Eredi" },
  { icon: <HelpCircle className="h-4 w-4" />, label: "F.A.Q." },
  { icon: <Camera className="h-4 w-4" />, label: "Foto" },
  { icon: <Briefcase className="h-4 w-4" />, label: "Lavora con noi" },
  { icon: <Globe className="h-4 w-4" />, label: "Lingua" },
  { icon: <CloudSun className="h-4 w-4" />, label: "Meteo" },
  { icon: <Calendar className="h-4 w-4" />, label: "Mio Calendario" },
  { icon: <Music className="h-4 w-4" />, label: "Musica" },
  { icon: <User className="h-4 w-4" />, label: "Profilo" },
  { icon: <Bell className="h-4 w-4" />, label: "Promemoria" },
  { icon: <Rocket className="h-4 w-4" />, label: "Rilascio" },
  { icon: <RotateCcw className="h-4 w-4" />, label: "Routine" },
  { icon: <Sword className="h-4 w-4" />, label: "Scacchi" },
  { icon: <Users className="h-4 w-4" />, label: "Socials" },
  { icon: <HardDrive className="h-4 w-4" />, label: "Spazio e Backup" },
  { icon: <ShoppingCart className="h-4 w-4" />, label: "Spesa" },
  { icon: <BookOpen className="h-4 w-4" />, label: "Storie" },
  { icon: <Hash className="h-4 w-4" />, label: "Sudoku" },
  { icon: <AlarmClock className="h-4 w-4" />, label: "Sveglie" },
  { icon: <Palette className="h-4 w-4" />, label: "Tema" },
  { icon: <Timer className="h-4 w-4" />, label: "Timer" },
  { icon: <Languages className="h-4 w-4" />, label: "Traduttore" },
  { icon: <Video className="h-4 w-4" />, label: "Video" },
  { icon: <PhoneCall className="h-4 w-4" />, label: "VideoChiama con Uazap" },
  { icon: <Mic className="h-4 w-4" />, label: "VoiceSuite" },
];

const upcomingFunctions = [
  { icon: <TreePine className="h-4 w-4" />, label: "Albero genealogico" },
  { icon: <Images className="h-4 w-4" />, label: "Album condiviso" },
  { icon: <PawPrint className="h-4 w-4" />, label: "Animali domestici" },
  { icon: <Headphones className="h-4 w-4" />, label: "Audiolibri" },
  { icon: <Home className="h-4 w-4" />, label: "Casa smart" },
  { icon: <UtensilsCrossed className="h-4 w-4" />, label: "Cibi preferiti" },
  { icon: <Copy className="h-4 w-4" />, label: "Clone" },
  { icon: <NotebookPen className="h-4 w-4" />, label: "Diario privato" },
  { icon: <Newspaper className="h-4 w-4" />, label: "Diario pubblico" },
  { icon: <Film className="h-4 w-4" />, label: "Film preferiti" },
  { icon: <GraduationCap className="h-4 w-4" />, label: "Formazione" },
  { icon: <FileText className="h-4 w-4" />, label: "CV ATS Lavoro" },
  { icon: <Mail className="h-4 w-4" />, label: "Lettere future" },
  { icon: <Library className="h-4 w-4" />, label: "Libri" },
  { icon: <MapPin className="h-4 w-4" />, label: "Luoghi del cuore" },
  { icon: <Clapperboard className="h-4 w-4" />, label: "Mio Film" },
  { icon: <Tv className="h-4 w-4" />, label: "Mia Serie" },
  { icon: <Newspaper className="h-4 w-4" />, label: "Notizie" },
  { icon: <UtensilsCrossed className="h-4 w-4" />, label: "Ricette di famiglia" },
  { icon: <CalendarHeart className="h-4 w-4" />, label: "Ricorrenze" },
  { icon: <Heart className="h-4 w-4" />, label: "Serie preferite" },
  { icon: <Dumbbell className="h-4 w-4" />, label: "Sport" },
  { icon: <BarChart3 className="h-4 w-4" />, label: "Statistiche" },
  { icon: <FileText className="h-4 w-4" />, label: "Testamento digitale" },
  { icon: <Ticket className="h-4 w-4" />, label: "Tickets" },
  { icon: <Plane className="h-4 w-4" />, label: "Viaggi" },
  { icon: <Printer className="h-4 w-4" />, label: "3D Print" },
];

const FunctionsShowcase = () => {
  const [showUpcoming, setShowUpcoming] = useState(false);

  return (
    <section className="py-20 relative">
      <div className="absolute inset-0 grid-pattern opacity-20" />
      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-12">
          <span className="text-primary text-sm font-medium tracking-wider uppercase">
            Tutto in un'App
          </span>
          <h2 className="font-display text-3xl md:text-4xl font-bold mt-4 mb-4">
            Le Funzioni del tuo<br />Gemello Digitale
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Oltre 35 funzionalità integrate per gestire ogni aspetto della tua vita digitale.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3 max-w-3xl mx-auto">
          {functions.map((fn, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/30 bg-primary/5 text-sm text-foreground select-none"
            >
              <span className="text-primary">{fn.icon}</span>
              {fn.label}
            </span>
          ))}
        </div>

        {/* Funzioni in arrivo */}
        <div className="mt-16 max-w-3xl mx-auto">
          <button
            onClick={() => setShowUpcoming(!showUpcoming)}
            className="flex items-center gap-2 mx-auto mb-8 text-xl font-display font-bold text-accent hover:text-accent/80 transition-colors"
          >
            Funzioni in arrivo
            <ChevronDown className={`h-5 w-5 transition-transform duration-300 ${showUpcoming ? 'rotate-180' : ''}`} />
          </button>

          <div className={`grid transition-all duration-500 ease-in-out ${showUpcoming ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
            <div className="overflow-hidden">
              <div className="flex flex-wrap justify-center gap-3">
                {upcomingFunctions.map((fn, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-accent/20 bg-accent/5 text-sm text-muted-foreground select-none"
                  >
                    <span className="text-accent/60">{fn.icon}</span>
                    {fn.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FunctionsShowcase;
