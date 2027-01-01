export const FAQ_GUEST_LIMIT = 5;
export const FAQ_GUEST_WINDOW_SECONDS = 3600;

export interface FaqFunctionKnowledge {
  name: string;
  category: string;
  description: string;
  location: string;
}

/**
 * Funzioni realmente presenti nel catalogo della dashboard.
 * Le voci "In arrivo" non vanno aggiunte: la F.A.Q. deve descrivere solo ciò
 * che una persona può aprire oggi.
 */
export const FAQ_FUNCTION_CATALOG: FaqFunctionKnowledge[] = [
  {"name": "Ristoranti", "category": "Organizzazione personale", "description": "Archivio privato dei ristoranti con nome, città, indirizzo, cucina, piatti preferiti, voto e note. Inserimento manuale, nessuna prenotazione automatica. I vecchi conti alla rovescia restano accessibili dai collegamenti precedenti.", "location": "/home?tab=personal&personalTool=restaurants"},
  {"name": "Cinema e serie TV", "category": "Organizzazione personale", "description": "Gestisce film e serie da vedere, in corso e visti; voto, note, stagione, episodio e uscita manuale. Nessun catalogo automatico.", "location": "/home?tab=watchlist"},
  {"name": "Diario della gratitudine", "category": "Organizzazione personale", "description": "Conserva da uno a tre momenti positivi per voce e permette di rileggere per mese.", "location": "/home?tab=gratitude"},
  {"name": "Spese e abbonamenti", "category": "Organizzazione personale", "description": "Registra spese personali, frequenza, scadenze e avvisi; stima totale mensile e annuale. Non gestisce addebiti o il piano dell’app.", "location": "/home?tab=bills"},
  {"name": "Luoghi del cuore", "category": "Organizzazione personale", "description": "Mappa Leaflet/OpenStreetMap, coordinate selezionabili, città, note e ricordi. Nessuna ricerca automatica di luoghi.", "location": "/home?tab=places"},
  {"name": "Cura delle piante", "category": "Organizzazione personale", "description": "Registra ultima annaffiatura, frequenza ed esposizione, calcola la prossima e crea un avviso facoltativo.", "location": "/home?tab=plants"},
  {"name": "Biblioteca personale", "category": "Organizzazione personale", "description": "Libri da leggere, in lettura, letti e da acquistare; autore, pagine, voto e citazioni.", "location": "/home?tab=books"},
  {"name": "Squadra del cuore", "category": "Organizzazione personale", "description": "Calendario partite, risultati e classifica inseriti manualmente dall’utente. Nessun risultato in diretta.", "location": "/home?tab=team"},
  {"name": "Menu settimanale", "category": "Organizzazione personale", "description": "Organizza pranzo e cena dal lunedì alla domenica e trasferisce gli ingredienti alla Spesa senza doppioni attivi. Non richiede dati sanitari.", "location": "/home?tab=menu"},
  {"name": "Checklist da non dimenticare", "category": "Organizzazione personale", "description": "Liste preimpostate e personalizzabili con spunte, contatore e azzeramento per riutilizzo.", "location": "/home?tab=checklists"},
  { name: "Promemoria", category: "Ogni giorno", description: "Crea e gestisci promemoria vocali o testuali.", location: "Home → Ogni giorno → Promemoria (/home?tab=reminders)" },
  { name: "Sveglie", category: "Ogni giorno", description: "Imposta e gestisci sveglie personalizzate.", location: "Home → Ogni giorno → Sveglie (/home?tab=alarms)" },
  { name: "Cucù", category: "Ogni giorno", description: "Avvisa l'ora con una sveglia parlante e volume crescente.", location: "Home → Ogni giorno → Cucù (/home?tab=cuckoo)" },
  { name: "Routine", category: "Ogni giorno", description: "Organizza attività e routine giornaliere.", location: "Home → Ogni giorno → Routine (/home?tab=routines)" },
  { name: "Meteo", category: "Ogni giorno", description: "Mostra le previsioni meteo per la zona scelta.", location: "Home → Ogni giorno → Meteo (/home?tab=weather)" },
  { name: "Mio Calendario", category: "Ogni giorno", description: "Consulta e gestisci il calendario personale e gli appuntamenti.", location: "Home → Ogni giorno → Mio Calendario (/home?tab=calendar)" },
  { name: "Musica", category: "Ogni giorno", description: "Conserva musica, playlist, collegamenti e preferenze musicali.", location: "Home → Ogni giorno → Musica (/home?tab=music)" },
  { name: "Spesa", category: "Ogni giorno", description: "Crea e gestisci la lista della spesa condivisa.", location: "Home → Ogni giorno → Spesa (/home?tab=grocery)" },
  { name: "Spesa Smart", category: "Ogni giorno", description: "Scansiona i codici a barre degli alimenti e consulta informazioni e punteggio del prodotto.", location: "Home → Ogni giorno → Spesa Smart (/home?tab=cibus)" },
  { name: "Storie", category: "Ogni giorno", description: "Racconta e conserva ricordi e storie personali.", location: "Home → Ogni giorno → Storie (/home?tab=stories)" },
  { name: "Timer", category: "Ogni giorno", description: "Usa timer, cronometro e conto alla rovescia.", location: "Home → Ogni giorno → Timer (/home?tab=timer)" },
  { name: "Globe Alert", category: "Ogni giorno", description: "Mostra notizie e allerte dal mondo.", location: "Home → Ogni giorno → Globe Alert (/home?tab=news)" },
  { name: "Foto", category: "Ogni giorno", description: "Raccoglie fotografie e album di ricordi.", location: "Home → Ogni giorno → Foto (/home?tab=photo)" },
  { name: "Video", category: "Ogni giorno", description: "Raccoglie e gestisce i video personali.", location: "Home → Ogni giorno → Video (/home?tab=video)" },
  { name: "Carte Fedeltà", category: "Ogni giorno", description: "Conserva e mostra le carte fedeltà.", location: "Home → Ogni giorno → Carte Fedeltà (/home?tab=loyalty)" },
  { name: "Time Machine", category: "Ogni giorno", description: "Recupera i contenuti eliminati e ancora disponibili nel Cestino.", location: "Home → Ogni giorno → Time Machine (/home?tab=timemachine)" },
  { name: "Telfy", category: "Ogni giorno", description: "Chiama e legge a voce gli avvisi delle funzioni secondo gli orari e gli anticipi scelti.", location: "Home → Ogni giorno → Telfy (/home?tab=telfy)" },
  { name: "Parlo con me stesso", category: "Funzioni A.I.", description: "Conversa con il proprio gemello digitale e conserva note e ricordi.", location: "Home → Funzioni A.I. → Parlo con me stesso (/home?tab=chat)" },
  { name: "AI in locale", category: "Funzioni A.I.", description: "Scarica ed esegue modelli AI sul dispositivo; non è disponibile nell'app iOS nativa.", location: "Home → Funzioni A.I. → AI in locale (/home?tab=localai)" },
  { name: "Agenda AI", category: "Funzioni A.I.", description: "Organizza attività e agenda con l'aiuto del gemello digitale.", location: "Home → Funzioni A.I. → Agenda AI (/home?tab=agenda)" },
  { name: "Avvocato AI", category: "Funzioni A.I.", description: "Fornisce informazioni generali sul diritto italiano, senza sostituire un professionista.", location: "Home → Funzioni A.I. → Avvocato AI (/home?tab=avvocato)" },
  { name: "Consigli", category: "Funzioni A.I.", description: "Spiega come svolgere attività pratiche della vita quotidiana.", location: "Home → Funzioni A.I. → Consigli (/home?tab=tips)" },
  { name: "F.A.Q.", category: "Funzioni A.I.", description: "Risponde sulle funzioni dell'app e permette di contattare l'assistenza.", location: "Home → Funzioni A.I. → F.A.Q. (/home?tab=faq), oppure pagina pubblica /faq" },
  { name: "Addestrami", category: "Funzioni A.I.", description: "Per i nuovi utenti la clonazione vocale è In arrivo: scelgono una voce gratuita del gemello o della gemella tra quelle del dispositivo, senza registrazioni né costi ElevenLabs. Solo i dieci account preesistenti abilitati conservano l'addestramento e ElevenLabs con i limiti attuali.", location: "Home → In arrivo → Addestrami; account preesistenti abilitati: Home → Funzioni A.I. → Addestrami (/home?tab=voicesuite)" },
  { name: "Traduttore", category: "Funzioni A.I.", description: "Traduce frasi e testi tra le lingue supportate.", location: "Home → Funzioni A.I. → Traduttore (/home?tab=translator)" },
  { name: "Word Hunt", category: "Giochi", description: "Gioco per trovare parole nascoste nella griglia.", location: "Home → Giochi → Word Hunt (/home?tab=games&game=wordhunt)" },
  { name: "Cruciverba", category: "Giochi", description: "Cruciverba in italiano.", location: "Home → Giochi → Cruciverba (/home?tab=games&game=crossword)" },
  { name: "Sudoku", category: "Giochi", description: "Sudoku classico con griglia 9×9.", location: "Home → Giochi → Sudoku (/home?tab=games&game=sudoku)" },
  { name: "Scacchi", category: "Giochi", description: "Partita a scacchi contro l'AI.", location: "Home → Giochi → Scacchi (/home?tab=games&game=chess)" },
  { name: "Chiama", category: "Attrezzi", description: "Avvia chiamate rapide verso i contatti scelti.", location: "Home → Attrezzi → Chiama (/home?tab=call)" },
  { name: "VideoChiama con Uazap", category: "Attrezzi", description: "Avvia una videochiamata tramite WhatsApp.", location: "Home → Attrezzi → VideoChiama con Uazap (/home?tab=uazap)" },
  { name: "Socials", category: "Attrezzi", description: "Raccoglie i collegamenti social e gli strumenti di condivisione.", location: "Home → Attrezzi → Socials (/home?tab=social)" },
  { name: "Sport", category: "Attrezzi", description: "Organizza allenamenti e importa dati di attività fisica compatibili.", location: "Home → Attrezzi → Sport (/home?tab=sport)" },
  { name: "Spazio e Backup", category: "Attrezzi", description: "Gestisce spazio cloud, backup crittografati ed esportazione o ripristino dei dati.", location: "Home → Attrezzi → Spazio e Backup (/home?tab=storage)" },
  { name: "TeraMemory", category: "Attrezzi", description: "Usa solo la chiave API personale Supermemory v5, custodita cifrata; guida, copia volontaria delle note memorizza senza cambiare originali, ricerca, eliminazione confermata e link ufficiali per esportare dati social. Nessuna password social, nessuna chiave condivisa, nessun invio automatico. Supermemory è una copia testuale, non backup completo: Console e app personale sono separate; copie e account Supermemory non vengono eliminati scollegando o cancellando Gemello. Costi dipendono dal piano Supermemory. Solo contenuti Training, mai dati Solo locale.", location: "Home → Attrezzi → TeraMemory (/home?tab=supermemory)" },
  { name: "FlightAware", category: "Attrezzi", description: "Consulta stato dei voli e tabelloni aeroportuali.", location: "Home → Attrezzi → FlightAware (/home?tab=flights)" },
  { name: "Eredi", category: "Profilo", description: "Configura gli eredi e le regole dell'eredità digitale.", location: "Home → Profilo → Eredi (/home?tab=heirs)" },
  { name: "Documenti", category: "Profilo", description: "Conserva e organizza i documenti personali.", location: "Home → Profilo → Documenti (/home?tab=documenti)" },
  { name: "Cassaforte", category: "Profilo", description: "Conserva in modo protetto informazioni e contenuti riservati.", location: "Home → Profilo → Cassaforte (/home?tab=cassaforte)" },
  { name: "Lavora con noi", category: "Profilo", description: "Mostra opportunità e permette di inviare una candidatura.", location: "Home → Profilo → Lavora con noi (/home?tab=careers)" },
  { name: "Lingua", category: "Profilo", description: "Cambia la lingua dell'app.", location: "Home → Profilo → Lingua (/home?tab=language)" },
  { name: "Profilo", category: "Profilo", description: "Gestisce dati del profilo, foto, account e abbonamento.", location: "Home → Profilo → Profilo (/home?tab=profile)" },
  { name: "Avi e Prole", category: "Profilo", description: "Gestisce la catena familiare e la trasmissione dell'eredità digitale.", location: "Home → Profilo → Avi e Prole (/home?tab=settings)" },
  { name: "Tema", category: "Profilo", description: "Personalizza colori e aspetto dell'app.", location: "Home → Profilo → Tema (/home?tab=theme)" },
];

export const FAQ_FUNCTION_KNOWLEDGE = FAQ_FUNCTION_CATALOG
  .map((fn) => `- ${fn.name} | Categoria: ${fn.category} | A cosa serve: ${fn.description} | Dove si apre: ${fn.location}`)
  .join("\n");
