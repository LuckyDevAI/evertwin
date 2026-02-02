export type LanguageId = 'it' | 'en' | 'es' | 'fr' | 'de';

export interface Language {
  id: LanguageId;
  name: string;
  flag: string;
}

export const languages: Language[] = [
  { id: 'it', name: 'Italiano', flag: '🇮🇹' },
  { id: 'en', name: 'English', flag: '🇬🇧' },
  { id: 'es', name: 'Español', flag: '🇪🇸' },
  { id: 'fr', name: 'Français', flag: '🇫🇷' },
  { id: 'de', name: 'Deutsch', flag: '🇩🇪' },
];

export const translations: Record<LanguageId, Record<string, string>> = {
  it: {
    // Navbar
    'nav.features': 'Funzionalità',
    'nav.solutions': 'Soluzioni',
    'nav.about': 'Chi Siamo',
    'nav.contact': 'Contatti',
    'nav.login': 'Accedi',
    'nav.start': 'Inizia Ora',
    
    // Hero
    'hero.badge': 'Tecnologia Digital Twin',
    'hero.title.1': 'Il Tuo',
    'hero.title.2': 'Gemello Digitale',
    'hero.title.3': 'per Persone Intelligenti',
    'hero.description': 'Crea repliche virtuali dei tuoi asset fisici e processi. Monitora, analizza e ottimizza in tempo reale con la potenza dell\'intelligenza artificiale.',
    'hero.cta.demo': 'Richiedi una Demo',
    'hero.cta.video': 'Guarda il Video',
    'hero.stat.accuracy': 'Accuratezza',
    'hero.stat.clients': 'Clienti',
    'hero.stat.monitoring': 'Monitoraggio',
    
    // Features
    'features.title': 'Funzionalità',
    'features.subtitle': 'Potenti',
    'features.description': 'Scopri tutte le funzionalità che rendono il tuo gemello digitale unico.',
    
    // Memories
    'memories.title': 'I Tuoi',
    'memories.title.highlight': 'Ricordi',
    'memories.title.end': 'per Sempre',
    'memories.description': 'Carica foto e video della tua vita. Ogni momento sarà preservato per l\'eternità, accessibile a chiunque tu voglia condividerlo.',
    'memories.gallery': 'Galleria dei Ricordi',
    
    // Eternal
    'eternal.title': 'Per',
    'eternal.title.highlight': 'l\'Eternità',
    'eternal.description': 'I tuoi ricordi, le tue storie, la tua voce - preservati per sempre.',
    
    // CTA
    'cta.title.1': 'Pronto a Trasformare il Tuo',
    'cta.title.2': 'Business',
    'cta.description': 'Unisciti a centinaia di aziende che stanno già utilizzando i gemelli digitali per ottimizzare le operazioni e ridurre i costi.',
    'cta.trial': 'Inizia la Prova Gratuita',
    'cta.expert': 'Parla con un Esperto',
    'cta.terms': '14 giorni di prova gratuita • Nessuna carta di credito richiesta',
    
    // Footer
    'footer.rights': 'Tutti i diritti riservati.',
    
    // Theme
    'theme.change': 'Cambia tema',
    
    // Language
    'language.change': 'Cambia lingua',
  },
  
  en: {
    // Navbar
    'nav.features': 'Features',
    'nav.solutions': 'Solutions',
    'nav.about': 'About Us',
    'nav.contact': 'Contact',
    'nav.login': 'Login',
    'nav.start': 'Get Started',
    
    // Hero
    'hero.badge': 'Digital Twin Technology',
    'hero.title.1': 'Your',
    'hero.title.2': 'Digital Twin',
    'hero.title.3': 'for Smart People',
    'hero.description': 'Create virtual replicas of your physical assets and processes. Monitor, analyze and optimize in real-time with the power of artificial intelligence.',
    'hero.cta.demo': 'Request a Demo',
    'hero.cta.video': 'Watch Video',
    'hero.stat.accuracy': 'Accuracy',
    'hero.stat.clients': 'Clients',
    'hero.stat.monitoring': 'Monitoring',
    
    // Features
    'features.title': 'Powerful',
    'features.subtitle': 'Features',
    'features.description': 'Discover all the features that make your digital twin unique.',
    
    // Memories
    'memories.title': 'Your',
    'memories.title.highlight': 'Memories',
    'memories.title.end': 'Forever',
    'memories.description': 'Upload photos and videos of your life. Every moment will be preserved for eternity, accessible to anyone you want to share it with.',
    'memories.gallery': 'Memory Gallery',
    
    // Eternal
    'eternal.title': 'For',
    'eternal.title.highlight': 'Eternity',
    'eternal.description': 'Your memories, your stories, your voice - preserved forever.',
    
    // CTA
    'cta.title.1': 'Ready to Transform Your',
    'cta.title.2': 'Business',
    'cta.description': 'Join hundreds of companies already using digital twins to optimize operations and reduce costs.',
    'cta.trial': 'Start Free Trial',
    'cta.expert': 'Talk to an Expert',
    'cta.terms': '14 days free trial • No credit card required',
    
    // Footer
    'footer.rights': 'All rights reserved.',
    
    // Theme
    'theme.change': 'Change theme',
    
    // Language
    'language.change': 'Change language',
  },
  
  es: {
    // Navbar
    'nav.features': 'Características',
    'nav.solutions': 'Soluciones',
    'nav.about': 'Nosotros',
    'nav.contact': 'Contacto',
    'nav.login': 'Acceder',
    'nav.start': 'Empezar',
    
    // Hero
    'hero.badge': 'Tecnología Digital Twin',
    'hero.title.1': 'Tu',
    'hero.title.2': 'Gemelo Digital',
    'hero.title.3': 'para Personas Inteligentes',
    'hero.description': 'Crea réplicas virtuales de tus activos físicos y procesos. Monitorea, analiza y optimiza en tiempo real con el poder de la inteligencia artificial.',
    'hero.cta.demo': 'Solicitar Demo',
    'hero.cta.video': 'Ver Video',
    'hero.stat.accuracy': 'Precisión',
    'hero.stat.clients': 'Clientes',
    'hero.stat.monitoring': 'Monitoreo',
    
    // Features
    'features.title': 'Características',
    'features.subtitle': 'Potentes',
    'features.description': 'Descubre todas las características que hacen único a tu gemelo digital.',
    
    // Memories
    'memories.title': 'Tus',
    'memories.title.highlight': 'Recuerdos',
    'memories.title.end': 'para Siempre',
    'memories.description': 'Sube fotos y videos de tu vida. Cada momento será preservado por la eternidad, accesible para quien quieras compartirlo.',
    'memories.gallery': 'Galería de Recuerdos',
    
    // Eternal
    'eternal.title': 'Para la',
    'eternal.title.highlight': 'Eternidad',
    'eternal.description': 'Tus recuerdos, tus historias, tu voz - preservados para siempre.',
    
    // CTA
    'cta.title.1': '¿Listo para Transformar tu',
    'cta.title.2': 'Negocio',
    'cta.description': 'Únete a cientos de empresas que ya usan gemelos digitales para optimizar operaciones y reducir costos.',
    'cta.trial': 'Prueba Gratuita',
    'cta.expert': 'Habla con un Experto',
    'cta.terms': '14 días de prueba gratis • Sin tarjeta de crédito',
    
    // Footer
    'footer.rights': 'Todos los derechos reservados.',
    
    // Theme
    'theme.change': 'Cambiar tema',
    
    // Language
    'language.change': 'Cambiar idioma',
  },
  
  fr: {
    // Navbar
    'nav.features': 'Fonctionnalités',
    'nav.solutions': 'Solutions',
    'nav.about': 'À Propos',
    'nav.contact': 'Contact',
    'nav.login': 'Connexion',
    'nav.start': 'Commencer',
    
    // Hero
    'hero.badge': 'Technologie Digital Twin',
    'hero.title.1': 'Votre',
    'hero.title.2': 'Jumeau Numérique',
    'hero.title.3': 'pour les Personnes Intelligentes',
    'hero.description': 'Créez des répliques virtuelles de vos actifs physiques et processus. Surveillez, analysez et optimisez en temps réel avec la puissance de l\'intelligence artificielle.',
    'hero.cta.demo': 'Demander une Démo',
    'hero.cta.video': 'Voir la Vidéo',
    'hero.stat.accuracy': 'Précision',
    'hero.stat.clients': 'Clients',
    'hero.stat.monitoring': 'Surveillance',
    
    // Features
    'features.title': 'Fonctionnalités',
    'features.subtitle': 'Puissantes',
    'features.description': 'Découvrez toutes les fonctionnalités qui rendent votre jumeau numérique unique.',
    
    // Memories
    'memories.title': 'Vos',
    'memories.title.highlight': 'Souvenirs',
    'memories.title.end': 'pour Toujours',
    'memories.description': 'Téléchargez des photos et vidéos de votre vie. Chaque moment sera préservé pour l\'éternité, accessible à qui vous voulez le partager.',
    'memories.gallery': 'Galerie de Souvenirs',
    
    // Eternal
    'eternal.title': 'Pour',
    'eternal.title.highlight': 'l\'Éternité',
    'eternal.description': 'Vos souvenirs, vos histoires, votre voix - préservés pour toujours.',
    
    // CTA
    'cta.title.1': 'Prêt à Transformer Votre',
    'cta.title.2': 'Entreprise',
    'cta.description': 'Rejoignez des centaines d\'entreprises qui utilisent déjà les jumeaux numériques pour optimiser les opérations et réduire les coûts.',
    'cta.trial': 'Essai Gratuit',
    'cta.expert': 'Parler à un Expert',
    'cta.terms': '14 jours d\'essai gratuit • Aucune carte de crédit requise',
    
    // Footer
    'footer.rights': 'Tous droits réservés.',
    
    // Theme
    'theme.change': 'Changer le thème',
    
    // Language
    'language.change': 'Changer la langue',
  },
  
  de: {
    // Navbar
    'nav.features': 'Funktionen',
    'nav.solutions': 'Lösungen',
    'nav.about': 'Über Uns',
    'nav.contact': 'Kontakt',
    'nav.login': 'Anmelden',
    'nav.start': 'Jetzt Starten',
    
    // Hero
    'hero.badge': 'Digital-Twin-Technologie',
    'hero.title.1': 'Ihr',
    'hero.title.2': 'Digitaler Zwilling',
    'hero.title.3': 'für Kluge Menschen',
    'hero.description': 'Erstellen Sie virtuelle Repliken Ihrer physischen Assets und Prozesse. Überwachen, analysieren und optimieren Sie in Echtzeit mit der Kraft künstlicher Intelligenz.',
    'hero.cta.demo': 'Demo Anfordern',
    'hero.cta.video': 'Video Ansehen',
    'hero.stat.accuracy': 'Genauigkeit',
    'hero.stat.clients': 'Kunden',
    'hero.stat.monitoring': 'Überwachung',
    
    // Features
    'features.title': 'Leistungsstarke',
    'features.subtitle': 'Funktionen',
    'features.description': 'Entdecken Sie alle Funktionen, die Ihren digitalen Zwilling einzigartig machen.',
    
    // Memories
    'memories.title': 'Ihre',
    'memories.title.highlight': 'Erinnerungen',
    'memories.title.end': 'für Immer',
    'memories.description': 'Laden Sie Fotos und Videos aus Ihrem Leben hoch. Jeder Moment wird für die Ewigkeit bewahrt, zugänglich für jeden, mit dem Sie ihn teilen möchten.',
    'memories.gallery': 'Erinnerungsgalerie',
    
    // Eternal
    'eternal.title': 'Für die',
    'eternal.title.highlight': 'Ewigkeit',
    'eternal.description': 'Ihre Erinnerungen, Ihre Geschichten, Ihre Stimme - für immer bewahrt.',
    
    // CTA
    'cta.title.1': 'Bereit, Ihr',
    'cta.title.2': 'Unternehmen',
    'cta.description': 'Schließen Sie sich Hunderten von Unternehmen an, die bereits digitale Zwillinge nutzen, um Abläufe zu optimieren und Kosten zu senken.',
    'cta.trial': 'Kostenlos Testen',
    'cta.expert': 'Mit Experten Sprechen',
    'cta.terms': '14 Tage kostenlos testen • Keine Kreditkarte erforderlich',
    
    // Footer
    'footer.rights': 'Alle Rechte vorbehalten.',
    
    // Theme
    'theme.change': 'Thema ändern',
    
    // Language
    'language.change': 'Sprache ändern',
  },
};
