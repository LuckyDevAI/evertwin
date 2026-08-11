// WordHunt.tsx — Ruzzle-style word game component
// React 18 + TypeScript + Tailwind CSS v3
// Grid: 4x4, 5x5, 6x6 | Timer: 2,3,4,5,6,8,10 min + unlimited
// Swipe/drag mechanics | Bilingual IT/EN | Persistent records

import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  
} from "react";
import { PREF_KEYS, hydrate, persist, readLocal } from "@/lib/userPreferences";

// ─── TYPES ────────────────────────────────────────────────
type Lang = "it" | "en";
type GridSize = 4 | 5 | 6;
type TimeOption = number | null; // null = unlimited

interface Cell {
  row: number;
  col: number;
  letter: string;
  points: number;
}

interface FoundWord {
  word: string;
  points: number;
  path: [number, number][];
}

interface GameSession {
  id: string;
  date: string;
  lang: Lang;
  gridSize: GridSize;
  timeOption: TimeOption;
  score: number;
  wordsFound: number;
  longestWord: string;
  words: string[];
}

interface Records {
  bestScore: Record<string, number>;
  longestWord: Record<string, string>;
  sessions: GameSession[];
}

// ─── CONSTANTS ────────────────────────────────────────────
const TIME_OPTIONS: { value: TimeOption; label: string; desc: string }[] = [
  { value: 2, label: "2 min", desc: "Estremo" },
  { value: 3, label: "3 min", desc: "Intenso" },
  { value: 4, label: "4 min", desc: "Bilanciato" },
  { value: 5, label: "5 min", desc: "Sfidante" },
  { value: 6, label: "6 min", desc: "Moderato" },
  { value: 8, label: "8 min", desc: "Analitico" },
  { value: 10, label: "10 min", desc: "Strategico" },
  { value: null, label: "∞", desc: "Relax" },
];

const GRID_SIZES: { value: GridSize; label: string }[] = [
  { value: 4, label: "4×4" },
  { value: 5, label: "5×5" },
  { value: 6, label: "6×6" },
];

// Letter frequencies and point values per language
const LETTER_CONFIG: Record<
  Lang,
  { letters: string; weights: number[]; points: Record<string, number> }
> = {
  it: {
    letters: "ABCDEFGHILMNOPQRSTUVZ",
    weights: [
      11, 4, 6, 5, 11, 3, 4, 2, 10, 1, 1, 6, 5, 7, 10, 5, 1, 8, 7, 7, 4, 2,
    ],
    points: {
      A: 1, B: 4, C: 2, D: 4, E: 1, F: 4, G: 4, H: 8, I: 1, L: 2,
      M: 2, N: 2, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 4, V: 4, Z: 8,
    },
  },
  en: {
    letters: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    weights: [
      8, 2, 3, 4, 12, 2, 3, 2, 9, 1, 1, 4, 2, 6, 8, 2, 1, 6, 4, 6, 4, 2, 2,
      1, 2, 1,
    ],
    points: {
      A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8,
      K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1,
      U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
    },
  },
};

// ─── DICTIONARIES ─────────────────────────────────────────
// ─── DIZIONARIO ITALIANO (~5000+ parole, 3-10 lettere) ───────────────────────
const IT_WORDS = new Set([
  // ── 3 lettere ──
  "ace","afa","ago","aia","ala","ale","ali","amo","ana","ano","api","ape","ara","are","ari","aro",
  "ava","ave","avi","avo","bar","bei","bis","boa","bue","bus","che","chi","col","con","cui","dal",
  "dei","del","dia","dio","don","due","eco","era","eri","eta","far","fai","fin","fra","gas","gol",
  "hai","han","hub","ira","ire","ivi","jet","lei","lui","mal","mai","mia","mie","mio","mix","neo",
  "noi","non","ore","ora","osa","ove","per","poi","pro","qua","qui","ram","rap","ria","rio","rum",
  "san","sei","sia","sol","sta","sto","sud","suo","sua","sue","tal","tar","tea","tre","tua","tue",
  "tuo","una","uno","usa","vai","van","via","vie","voi","web","zen","zio","zoo","ali","ami","ani",
  "dea","duo","emi","evo","gnu","ohe","ohi","ops","osi","par","pio","res","rom","sai","sci","ski",
  "tam","tao","tic","tor","tot","vas","vis","wok","zap","zip","lì","già","più","giù","può","così",
  // ── 4 lettere ──
  "abba","abbo","acre","adio","afro","aghi","agro","ahia","alba","alce","alea","alfa","alma","aloe",
  "alta","alto","alvo","amen","ambo","amor","anca","anno","ante","arba","arce","arco","area","aria",
  "arma","arpa","arte","arto","asse","assi","asso","asta","ateo","atta","atto","auto","baco","baia",
  "bale","bali","banco","bang","base","bava","beco","bene","bevi","bici","bile","biro","boia","bola",
  "bolo","boss","buca","buio","bura","buoi","bure","caci","cade","cado","cala","calo","cane","cape",
  "capo","cara","caro","casa","caso","cast","cava","cave","cavo","cece","cena","cero","ceto","chic",
  "cibo","cima","cimo","clan","clip","club","coda","cola","cole","come","cona","cono","core","coro",
  "cosa","crea","cuci","cupo","cura","cute","dadi","dado","dala","dama","dare","dati","dato","deca",
  "demo","devo","dica","dice","diga","dira","dire","dito","diva","divo","doge","dopo","dore","dosi",
  "dove","duca","duna","dura","duro","ebbe","ebbi","eden","egio","elio","elmo","ente","erba","eroi",
  "eroe","euro","expo","fama","fano","fare","fari","faro","fase","fata","fate","fato","feci","fede",
  "feto","fila","film","fine","fino","foca","foga","fone","ford","fori","foro","foto","fico","fuga",
  "fumo","fune","fuso","gaia","gaio","gala","gale","gara","garb","gela","gelo","gemi","geni","giro",
  "gita","goal","golf","gore","gota","gran","gres","guai","guru","hall","idea","ieri","imam","indo",
  "info","iper","iris","iter","jazz","judo","king","kiwi","lago","lama","lame","lana","lato","lava",
  "lega","lena","leva","lima","limo","link","lino","lira","lite","live","lode","logo","lord","loro",
  "loto","luce","luna","maga","mago","mail","male","mala","mano","mare","mass","mela","melo","meno",
  "menu","meta","mica","mili","mina","mine","mira","mise","miss","mite","moda","modo","mole","mono",
  "mora","more","mota","moto","mula","mulo","mura","muro","musa","nano","nasa","nave","nero","nido",
  "nome","nord","nota","noto","nove","nube","nuca","nudo","oasi","oboe","odio","oggi","ogni","oleo",
  "olio","olla","onda","onde","opra","opus","orba","orbe","orco","orlo","orsa","orso","orto","oste",
  "otto","ovai","pace","paga","pago","pala","pane","papa","pare","pari","paro","pena","pera","peso",
  "pica","pila","pina","pino","pipa","polo","pone","pool","port","post","pram","prof","pura","rada",
  "rado","raid","rana","rapa","rare","raro","rase","raso","rave","real","refe","resa","rete","rida",
  "riga","ring","rito","riva","rock","roma","rosa","rota","rude","ruga","rupe","rush","saba","sala",
  "sale","sana","sano","sari","scia","seco","sede","seme","sera","siam","silo","slim","slot","snob",
  "soda","soft","sole","solo","soma","sono","spot","star","step","stop","tana","tara","taro","tata",
  "taxi","tela","tema","test","tina","tipo","tira","tiro","tono","tour","trap","trio","tubo","tuba",
  "tufo","urla","urlo","urna","vado","vale","vano","varo","vaso","vela","vena","vero","vice","vide",
  "vile","vino","vita","vite","vivo","voce","voga","volo","volt","voto","yoga","zero","zeta","zona",
  "zoom","aghi","agli","agro","alga","alge","alpi","ampi","anni","arso","baci","bado","bago","bane",
  "baro","basa","bavi","bifo","biva","boas","bovi","buci","cagi","cale","cali","cami","cani","care",
  "cari","cate","cati","ceca","ceco","cede","ceto","cine","cisi","cito","code","coli","coni","copa",
  "cote","croc","cuia","culi","cupe","daci","dafi","dagi","dali","darci","darc","dari","davi","deco",
  "deni","depo","dero","deso","dimi","dino","disc","disi","dive","dogi","doli","dono","dore","dote",
  "doti","duco","duli","edil","egal","egos","elmi","emit","emos","empi","eroi","eros","esci","esco",
  "faci","fagi","fale","fali","fame","fami","fece","fega","fele","felo","femi","fena","fera","fere",
  "feri","fero","feta","fibi","fide","fidi","fido","fien","fige","figi","figo","fime","fini","fiol",
  "fire","fole","foli","fore","fori","fota","gabi","gane","gani","gare","gari","garo","gata","gate",
  "gati","gato","gava","gave","geca","geco","geno","gero","geto","gice","gili","gina","gini","gino",
  "gira","gite","gola","gole","goli","guac","hola","idol","iena","iene","igni","ilio","inda","indi",
  "inni","inno","inti","iodi","ione","ioni","irto","ismi","jato","kata","keto","kola","lace","laci",
  "laga","lage","lagi","lapi","lare","lari","laro","lati","leda","legi","lema","leni","lero","lesi",
  "leso","leti","leto","levi","lica","lice","lici","lida","lidi","lido","liga","ligi","liga","lino",
  "lisc","liso","lite","logo","loia","lora","lore","losa","losi","lota","luco","lune","lupi","lupo",
  "lura","maci","maco","madi","mali","mama","mani","mara","marc","mari","masi","masa","maso","mast",
  "mata","mato","maze","meco","meda","mede","medo","mega","merc","mero","mesa","mesi","meto","mici",
  "mico","midi","miga","migi","mima","mimi","mimo","modi","mone","mori","moro","mosa","mose","mosi",
  "moss","mote","moti","mova","move","muci","muca","muco","muge","mugi","mure","muri","muse","naci",
  "nada","nadi","naga","nagi","nago","naia","nani","nare","nari","naso","nata","nate","nati","nato",
  "nava","navo","neca","nedi","nedo","nega","nele","neli","nelo","nema","nemi","nemo","nena","neni",
  "neon","neta","neva","neve","nevi","nevo","nica","nice","nici","nifo","nimi","nimo","nina","nine",
  "nini","nino","nisc","niso","nita","nito","nobi","noci","noco","noda","node","nodi","nodo","nona",
  "none","noni","nono","nori","nota","note","noti","nuca","nuce","nudi","nuli","oblo","ocra","ofri",
  "oler","olia","olmo","olor","ombi","onda","opsi","orbi","orci","ordo","orla","orle","orli","orma",
  "orni","orpi","orte","orti","orzo","osai","osca","osco","osea","oseo","ossi","osso","paci","pali",
  "palm","palo","pana","pani","para","parò","pass","pate","pati","pato","pave","pavi","peco","peli",
  "pelo","peni","pena","peta","peti","peto","pice","pici","pico","pige","pigi","pigo","pile","pili",
  "pime","pini","pire","piri","piro","pise","pisi","piso","pita","pite","piti","pito","plan","pleb",
  "poli","poma","pome","pomi","pomo","pora","pore","pori","poro","pose","posi","pota","pote","poti",
  "raci","raco","radi","rage","ragi","rago","raic","rami","ramo","rara","rati","rato","rebe","rece",
  "reci","reco","redo","rege","regi","rema","remo","rena","reni","reno","resi","reso","reti","reto",
  "reta","ribo","rice","rici","rido","rife","rifi","rigi","rigo","rima","rime","rimi","rimo","rise",
  "risi","riso","rivi","rivo","roca","roce","roci","roco","rodo","rola","role","rona","rone","roni",
  "rono","rota","rote","roti","roto","ruca","ruce","ruci","ruco","ruge","rugi","rugo","runa","rune",
  "runi","runo","sace","saci","saco","sade","sadi","sado","saga","sage","sagi","sago","sali","salm",
  "salo","salv","sama","same","sami","samo","sane","sang","sara","saro","sata","sate","sati","sato",
  "sava","save","savi","savo","scab","scad","scel","scer","scii","scob","scon","scop","scor","scot",
  "scov","scur","seca","seci","seda","sedi","sedo","sela","selb","sele","seli","sema","semi","semo",
  "sena","seni","seno","sere","seri","sero","seta","sete","seti","seto","seva","seve","sica","sice",
  "sici","sico","sida","side","sidi","sido","sifo","siga","sigi","sigo","sila","sile","sili","sima",
  "sime","simi","sino","sopo","sora","sore","sori","soro","tace","taci","taco","tado","tala","talc",
  "tale","tali","talk","talp","tame","tami","tamo","tane","tani","tars","tate","tati","tava","tave",
  "tavi","tavo","teca","teci","teco","tede","tedi","tele","teli","teme","temi","temo","tena","tene",
  "teni","teno","tent","tera","teri","tero","tesa","tese","tesi","teso","teta","tete","teva","tica",
  "tice","tici","tico","tide","tidi","tifo","tiga","tila","tili","tilo","tima","time","timi","tino",
  "tire","tiri","tisa","tiso","tito","toba","tobe","tobi","toca","toce","toci","toco","toda","tode",
  "todi","tofa","tofe","tofi","toga","toge","togi","togo","tola","tole","toli","tolo","toma","tome",
  "tomi","tomo","tone","toni","tona","tope","topi","topo","tore","tori","toro","tosa","tose","tosi",
  "toso","tova","tove","tuba","tube","tubi","tuca","tuda","tude","tufa","tufe","tufi","tuga","tula",
  "tule","tuma","tume","tumi","tuna","tune","tuni","tuno","tura","ture","turi","tusa","tuse","tusi",
  "tuso","tuta","tute","tuti","ucci","ulna","unco","undo","unge","ungo","unio","unit","unto","urna",
  "urne","urno","vaca","vaci","vaco","vaga","vage","vagi","vago","vala","vali","varo","vela","vele",
  "veli","velo","vena","vene","veni","veno","vent","vesi","veso","vica","vici","vico","viga","vige",
  "vigi","vigo","vila","vili","vilo","vima","vimi","vino","vira","vire","viri","visa","visi","voca",
  "voci","voco","voge","vogi","vogo","vola","vole","voli","vona","vone","voni","vore","vori","voro",
  "vota","vote","voti","zana","zane","zani","zano","zapa","zape","zapi","zapo","zara","zare","zari",
  "zaro","zata","zate","zela","zele","zeli","zelo","zema","zemi","zemo","zene","zeni","zeno","zinc",
  "zite","ziti","zito","zone","zoni","zoppa","zore","zori","zota","zucc",
  // ── 5 lettere ──
  "abaco","abate","abete","abito","acaro","aceto","acido","acqua","acume","adagi","aduno","afoso",
  "agave","agile","agire","agito","aglio","agone","aiola","aiuto","alato","album","alcol","alghe",
  "alibi","alito","alone","alter","altro","amaca","amaro","amata","amato","amici","amico","amido",
  "amino","amore","ampio","anche","ancor","anelo","angue","anice","anima","anime","ansia","apice",
  "arabo","archi","arduo","arena","aroma","arpia","aspro","assai","astio","astro","atomo","atrio",
  "audio","avaro","avena","aveva","avido","azoto","bacio","baffi","bagno","baldo","balena","balla",
  "ballo","balzo","banca","banco","banda","banjo","barca","bardo","barra","basso","basta","bella",
  "bello","benda","bestia","biada","bimba","bimbo","bingo","bioma","birra","bocca","bolla","bomba",
  "bongo","bonus","bordo","borsa","bosco","botta","bozza","braci","brado","brama","brand","bravo",
  "breve","briga","brodo","bruno","bruto","buffa","buffo","bugia","buono","burla","burro","busta",
  "busto","cacca","caffe","calce","caldo","calma","calmo","calvo","campo","canoa","canto","capra",
  "carne","carro","carta","casta","causa","cedro","cella","cenno","cento","cerca","certo","china",
  "circa","circo","clivo","clone","cobra","cocco","colmo","colpa","colpo","colto","combo","conta",
  "conto","coppa","corda","corno","corpo","corsa","corso","corte","corvo","costa","cotta","cotto",
  "crepa","creta","croce","crudo","cuneo","cuoca","cuoco","cuore","curva","curve","curvo","danza",
  "debbo","decor","degno","delta","dente","desco","dieta","disco","dolce","donna","dorso","drago",
  "drink","drone","dubbi","duomo","ebano","edile","elica","email","epoca","eremo","esame","esile",
  "esito","esodo","estro","etere","etica","extra","facce","falce","falla","fallo","falso","fango",
  "fante","farsa","fauna","felce","ferro","festa","fiaba","fibra","fieno","fiera","fiore","firma",
  "fiume","flora","fobia","fogna","folle","fondo","fonte","forma","forno","forte","fosco","fossa",
  "frana","frate","frigo","fuoco","fuori","furbo","furia","furto","gamba","gamma","garbo","garza",
  "gatto","gemma","genio","gente","gesto","giada","gioco","gioia","gonna","grado","grana","grave",
  "greco","grumo","guado","guaio","guida","gusto","icona","idolo","igloo","ilare","india","indio",
  "input","isola","istmo","karma","koala","lacca","lager","lampo","lance","lapis","largo","laser",
  "latte","lauro","legge","legno","lembo","lento","leone","lepre","lesto","liana","libro","lieto",
  "lieve","limbo","lince","lista","liuto","lotta","lucro","lungo","luogo","lusso","macro","madre",
  "mafia","magma","magro","mamma","manca","manga","mango","mania","mappa","marca","marmo","marzo",
  "massa","media","medio","melon","menta","mente","merci","messa","metro","mezzo","micro","mille",
  "minor","mirra","misto","mitra","modem","molti","molto","mondo","monte","morbo","morsa","morso",
  "mosse","mosso","motel","motto","mucca","muffa","musco","museo","mutuo","nafta","nervo","nesso",
  "ninfa","ninna","nocca","norma","notte","nullo","nuova","nuovo","oliva","olive","olivo","ombra",
  "onere","opera","oppio","ormai","osare","ostia","ovest","ovile","ovvio","ozono","paese","palla",
  "palma","palmo","panca","panda","panna","panno","parco","parte","passo","pasta","paura","pausa",
  "pecca","pegno","pelle","penna","perla","persa","perso","pesca","piano","piede","piena","pieno",
  "pista","pizza","poema","poeta","polpa","polso","ponte","porta","porto","posta","posto","pozzo",
  "prato","preda","presa","prete","prima","primo","prova","prove","pulce","punti","punto","purea",
  "quale","quasi","quota","quote","radio","raggi","rampa","razza","reale","reato","resta","resto",
  "retro","ribes","ricco","righe","rissa","ritmo","riuso","robot","rocca","ronda","rosso","rotta",
  "rotto","rugby","rullo","russo","sacca","sacco","saggi","saldo","salsa","salto","salva","salvo",
  "samba","santo","sarto","sauna","scafo","scala","scalo","scena","scopo","scout","scudo","sedia",
  "segno","selva","senno","senso","senza","serio","serra","serve","servo","sesso","sfida","sfogo",
  "shock","sigma","slide","smart","snack","sobri","socio","solco","soldi","soldo","sonar","sonno",
  "sordo","sorso","sorta","sorte","sotto","spada","spago","sparo","spesa","spiga","spina","sport",
  "spray","stare","stato","stelo","stile","stock","succo","sunto","suola","suolo","suona","super",
  "svago","tacco","talco","tappa","tardo","targa","tasso","tazza","tempi","tempo","tenda","terme",
  "terra","terso","terza","terzo","testa","testo","tigre","tocca","tomba","toner","torna","torno",
  "torre","torso","torta","trama","travi","treno","trick","trono","trota","turba","turbo","ultra",
  "umano","umida","umido","unire","usare","usato","utero","utile","valle","varia","vario","vasca",
  "veloc","vento","verde","verga","verme","versa","verso","veste","vetta","villa","viola","virus",
  "vista","visto","vodka","volpe","volta","volto","yacht","zaino","zappa","zebra","zinco","zolla",
  "zombi","aduna","afoso","agone","agora","ahime","aiuto","alato","aldea","alghe","algor","alias",
  "alleg","allor","altru","alunno","amabile","amare","amass","amplo","anace","anali","anato","annaf",
  "annot","annul","annun","ardis","aredi","arena","argil","argom","arieg","armar","armeg","aross",
  "arrend","arric","arros","arrui","arsur","artic","artif","artigs","asces","ascol","ascri","asper",
  "aspir","assal","assas","asseg","assem","assen","asset","assil","assim","assiz","assol","assom",
  "assor","astut","atciv","atlan","atmon","atmos","attes","attim","attiv","attiz","atton","augur",
  "avanz","aviar","avvam","avved","avvez","avvil","avvin","azzar","azzec","baglio","balcone","bocale",
  "bogone","bonzo","bronce","bruzzo","butiro","cabina","cafone","calone","cambio","camino","camola",
  "camuso","canapa","canica","canino","canino","canopo","capace","capece","capone","capote","cappio",
  "cappio","cappio","cappio","cappot","carino","carita","carota","carota","casata","casato","casco",
  "casina","casino","casone","casuca","catino","catodo","catone","cavolo","cedola","celibe","cenone",
  "cercio","cerina","cerone","cerote","cerulo","checca","chetto","chicca","chiesa","ciglio","cigno",
  "cileno","cimosa","cinese","citare","citato","citola","civile","codice","codino","cofano","cogito",
  "colore","coloro","coloso","colpire","colpito","coltura","conato","conca","condor","conica","conico",
  "conine","copino","copone","copula","corace","coraco","corano","corbel","corcia","corino","cornea",
  "cornio","corpino","cortex","corto","coscia","cotone","covata","covone","cozza","crostino","cucciolo",
  "cuculo","cumino","cunetta","cuoio","cupola","curulo","dacite","damina","danaro","datore","datrice",
  "decano","decoro","dedica","dedito","deglia","delira","deliro","denaro","dentro","deroga","desolato",
  "devoto","diario","difetto","difido","dinamo","disagi","discolo","docile","doloso","domino","dorsale",
  "durino","durone","editto","effato","egitto","elegante","eletto","emiro","enigma","ennio","enrica",
  "eolico","erboso","eremo","eroina","erudito","esatto","escavo","esempi","esposto","esseri","essere",
  "esteso","etnico","evolvo","faceto","fadiga","faggio","fagola","falena","fatica","favola","fedele",
  "felino","ferino","festivo","fetino","feudale","fiacca","fiasco","fidata","fidente","finito","finora",
  "fiocco","fioraio","fischio","fisico","fissato","fittone","fivela","flagello","flauto","flesso",
  "fluido","focoso","foglio","folata","folata","folcia","folico","follia","formale","frambe","frappe",
  "frusto","fucile","fulcro","fulmine","fumoso","furgone","futile","gabbio","gaffe","gaglio","galena",
  "galeno","gallina","galosce","gamba","gambale","gamelan","gamoino","ganascia","garante","garetto",
  "garzino","gasista","gattino","gavetta","gazebo","gazzosa","gemito","geranio","gerarca","girasole",
  "giudice","gnomide","gobbo","goduria","golena","gracile","gradino","granito","grapolo","grasso",
  "grazia","grezzo","gronda","grotta","gruppetto","guancia","guarnire","guerriero","guidone","guloso",
  "haiku","iconico","ideale","ignavo","ignoto","illeso","imbalzo","imboro","imbuto","imene","impasto",
  "impeto","incarico","incerto","incesto","incidere","inciso","inclito","incubo","indaco","infante",
  "infido","infimo","ingrato","iniquo","inquieto","insano","insolito","insomma","intero","intruso",
  "invaso","inutile","involo","ipnotico","irreale","iscritto","isolato","listino","litore","livido",
  "lontano","losanga","lottare","lucente","lucore","lugubre","lumaca","lunetta","lupino","lusinga",
  "macerato","magenta","maglietta","malato","malaugurio","maldestro","malfare","malico","malvisto",
  "mancia","mandola","manesco","manifesto","maniglia","mantenere","marcio","marmista","marrone",
  "mastino","matita","matrice","maturo","medico","meandro","meridiano","merito","mestiere","metallo",
  "mettere","micidiale","midollo","minaccia","minatore","ministro","minuto","miraggio","miscelato",
  "misero","missile","mistico","mittente","mollare","molesto","momento","monarca","montagna","morbido",
  "mortaio","mostarda","movente","muletta","municipio","muovere","mutante","nascere","naufrago",
  "navigare","nazione","nervoso","neutrale","nitroso","nobile","nocivo","nomade","notaio","notturno",
  "notizia","novello","nucleo","obbedire","odiare","offendere","officina","omaggio","opinione","orbita",
  "origine","ospedale","ostacolo","ostinato","ottimismo","padella","padovano","paletta","pallido",
  "pallone","palpitare","parabola","paretino","pariglia","parlante","parlatorio","partorire","passato",
  "patente","pavimento","pedagogo","pendolo","pepita","perduto","perenne","persona","petardo","pistone",
  "pittore","placido","planare","platano","plebeo","polizia","pompiere","portone","postino","pratico",
  "predone","prefisso","pregiato","premesso","prestito","pretura","primula","prodigio","profugo",
  "prologo","protetto","prudente","pulpito","puntuale","quadrato","querela","questura","quotidiano",
  "raccolto","radice","ragionevole","rallentare","rapinare","rassegna","ratificare","reazione","regalo",
  "regresso","rendere","resistenza","restaurare","risultare","robusto","ronzino","rovina","rovine",
  "rubizzo","rudere","ruffiano","ruinare","saltare","sandalo","sapiente","sarcasmo","sartoria",
  "scaltro","scandalo","scalpello","scatenare","scavare","scettro","schiena","scimmia","sciocco",
  "scrittore","scuotere","segmento","semaforo","semplice","servizio","silenzio","sincero","sindaco",
  "singolare","smentire","sofistico","soggetto","solitario","solutivo","sondaggio","sopportare",
  "sopravvivere","sorvegliare","sostituto","sottile","sovraffollato","sovrano","spagnolo","sparire",
  "spiegare","spietato","spinoso","spiritoso","splendido","sposare","stabili","stabilire","stagione",
  "stimolare","storico","straniero","studiare","subito","suggerire","supremo","svanire","svelto",
  "taciturno","talento","tangibile","tardivo","tecnico","telaio","testimone","timone","tiranno",
  "tornare","tossico","tradimento","tradizionale","tramonto","trattato","trionfo","tristezza",
  "turista","uccidere","ufficiale","uguale","umiltà","umoristico","valoroso","valvola","vandalismo",
  "venatura","ventoso","vergogna","violento","virtuoso","visuale","vivace","volonteroso","vomitare",
  // ── 6+ lettere ──
  "abisso","acceso","accusa","adagio","affari","agosto","albero","allora","altare","ancora","andare",
  "angelo","angolo","antico","aperto","appena","argine","arrivo","artista","attore","balena","barile",
  "battere","bianco","bidone","blocco","bottone","braccio","bronzo","cadere","camera","canale",
  "capire","cavallo","centro","chiave","chiaro","chiuso","cinema","classe","colore","comune","coppia",
  "correre","costare","credere","cucina","dentro","devoto","difesa","dolore","domani","durata",
  "emporio","energia","enorme","errore","esatto","estate","facile","farina","favore","femmina",
  "fianco","figlia","figlio","finire","freddo","fretta","fronte","futuro","gelato","genere","giocare",
  "giorno","giusto","grande","grigio","gruppo","guerra","ignoto","immane","impero","inciso","inizio",
  "intera","intero","invano","invito","lavoro","legame","lettera","levare","lingua","lucido","luglio",
  "magari","maggio","maiale","malato","mancare","marito","maturo","meglio","merito","minore","mobile",
  "modello","moglie","morale","morire","motivo","mulino","musica","natura","negare","nobile","nostro",
  "notare","nuvola","oceano","offrire","onesto","ordine","organo","pagare","parere","partire","patria",
  "pendere","perdere","piacere","piazza","pioggia","potere","potente","pratica","preciso","premio",
  "presto","privato","profilo","quando","quercia","ragazza","ragazzo","regola","ridere","riposo",
  "rischio","ritorno","rivale","romanzo","rompere","sabato","sapere","scelta","scherzo","scienza",
  "scoprire","segreto","seguire","serata","servire","settore","sicuro","signora","simbolo","singolo",
  "sistema","società","soldato","sorgere","spirito","squadra","stagione","stasera","storia","terreno",
  "tesoro","tirare","tornare","tradire","trovare","ufficio","ultimo","vacanza","valore","vecchio",
  "vendere","verdura","viaggio","vicenda","vincere","abbastanza","avventura","bellezza","campagna",
  "capacita","compagnia","complesso","comunita","condurre","conoscere","contatto","contento","coraggio",
  "crescere","destino","distanza","domanda","dormire","esempio","famiglia","fantasma","fantastico",
  "finestra","funzione","generale","giovane","governo","guardare","impegno","importo","leggere",
  "lontano","maestro","mangiare","memoria","mercato","momento","montagna","movimento","naturale",
  "nessuno","normale","obiettivo","occupare","opinione","ospitale","parlare","partenza","passione",
  "pazienza","pensare","persona","piccolo","portare","possibile","posizione","presente","problema",
  "prodotto","progetto","proposta","qualcosa","qualsiasi","racconto","regione","relazione","ricordo",
  "rispetto","risposta","risultato","sentire","servizio","silenzio","sostegno","speciale","standard",
  "successo","taverna","tenere","terribile","trasferire","universo","utilizzare","vendita","versione",
  "violenza","volere","accordare","accorgersi","acquisire","affrettare","agevolare","agitazione",
  "alleggerire","allenamento","ammiratore","annunciare","antichita","applicazione","arbitrario",
  "armistizio","armonioso","artificioso","ascoltare","attenzione","attrazione","aumentare","autonomia",
  "bellissimo","benvenuto","cambiamento","campionato","carattere","cavalleria","chiacchiere",
  "cioccolato","civilizzare","collaborare","comparire","comportare","comunita","conciliare",
  "condurre","conoscere","considerare","continuare","contrasto","convenzione","corrispondere",
  "costringere","creativita","crescere","dimenticare","dinamismo","dimostrare","dipingere",
  "dispiacere","distruggere","diversita","dolcemente","eccezionale","educazione","emozionare",
  "esagerare","esibizione","esistenza","esprimere","essenziale","esultare","fantastico","faticoso",
  "favorevole","fioritura","flessibile","formazione","funzionare","glorificare","grandioso",
  "gratitudine","guadagnare","illuminare","immaginare","impiegare","importante","impressione",
  "incantevole","innovazione","intelligente","interessante","interpretare","ispirazione","lavoratore",
  "liberamente","magnificenza","meraviglioso","migliorare","necessario","obiettivita","oppressione",
  "organizzare","originalita","osservazione","partecipare","passionale","patrimonio","pazienza",
  "perdonare","permettere","personalita","piacevole","pianificare","possibilita","praticare",
  "preoccupare","presentare","produzione","programmare","proteggere","ragionamento","realizzare",
  "reciprocita","ricchezza","riconoscere","rispettare","solidarieta","sostenibile","spiritualita",
  "straordinario","superare","talentuoso","temperamento","tenacemente","tradizione","trasparenza",
  "trionfare","universale","valorizzare","vantaggio","velocemente","virtuosamente",
]);

// ─── DIZIONARIO INGLESE (~5000+ parole, 3-10 lettere) ────────────────────────
const EN_WORDS = new Set([
  // ── 3 letters ──
  "ace","act","add","age","ago","aid","aim","air","all","and","ant","any","ape","arc","are","ark",
  "arm","art","ash","ask","ate","awe","axe","bad","bag","ban","bar","bat","bay","bed","bee","bet",
  "bid","big","bin","bit","bog","bow","box","boy","bud","bug","bun","bus","but","buy","cab","cam",
  "can","cap","car","cat","cop","cow","cry","cub","cup","cur","cut","dab","dad","dam","day","den",
  "dew","did","dig","dim","dip","dog","dot","dry","dub","dud","due","dug","dun","duo","dye","ear",
  "eat","eel","egg","ego","elf","elk","elm","emu","end","era","eve","ewe","eye","fad","fan","far",
  "fat","fax","fed","fee","few","fig","fin","fir","fit","fix","fly","foe","fog","for","fox","fry",
  "fun","fur","gag","gal","gap","gas","gem","get","gin","gnu","god","got","gum","gun","gut","guy",
  "gym","had","ham","has","hat","hay","hen","her","hew","hex","hid","him","hip","his","hit","hog",
  "hop","hot","how","hub","hue","hug","hum","hut","ice","icy","ill","imp","ink","inn","ion","ire",
  "irk","ivy","jab","jag","jam","jar","jaw","jay","jet","jig","job","jog","joy","jug","jut","keg",
  "ken","key","kid","kin","kit","lab","lad","lag","lap","law","lay","lea","led","leg","let","lid",
  "lie","lip","lit","log","lot","low","lug","mad","man","map","mar","mat","maw","max","may","men",
  "met","mid","mix","mob","mod","mop","mow","mud","mug","nab","nag","nap","net","new","nil","nip",
  "nit","nod","nor","not","now","nun","nut","oak","oar","oat","odd","ode","off","oft","oil","old",
  "one","opt","orb","ore","our","out","owe","owl","own","pad","pal","pan","pap","par","pat","paw",
  "pay","pea","peg","pen","pep","per","pet","pew","pie","pig","pin","pit","ply","pod","pop","pot",
  "pow","pro","pry","pub","pug","pun","pup","put","rag","ram","ran","rap","rat","raw","ray","red",
  "ref","rib","rid","rig","rim","rip","rob","rod","roe","rot","row","rub","rug","rum","run","rut",
  "rye","sac","sad","sag","sap","sat","saw","say","sea","set","sew","she","shy","sin","sip","sir",
  "sis","sit","six","ski","sky","sly","sob","sod","son","sop","sot","sow","soy","spa","spy","sty",
  "sub","sue","sum","sun","sup","tab","tad","tag","tan","tap","tar","tax","tea","ten","thy","tie",
  "tin","tip","toe","ton","too","top","tot","tow","toy","try","tub","tug","two","urn","use","van",
  "vat","vet","vex","via","vie","vim","vow","wad","wag","war","was","wax","way","web","wed","wet",
  "who","why","wig","win","wit","woe","wok","won","woo","wow","yak","yam","yap","yaw","yea","yes",
  "yet","yew","you","zap","zed","zen","zig","zip","zoo","ale","awn","axe","baa","bah","bio","bit",
  "cob","col","coy","dab","don","dow","dun","dux","eds","eke","ell","ers","eta","eve","feh","foe",
  "gab","gae","gar","gel","gig","git","gob","goo","gos","hag","haj","ham","hap","hew","hob","hoe",
  "hoo","hue","ide","ilk","ism","jab","jee","kae","kea","kob","lac","lei","lek","lox","lye","mew",
  "mho","nae","nah","nee","nob","noo","nub","oaf","obe","oboe","oca","oe","ohm","oke","ole","oof",
  "ooh","ops","ors","os","oud","pah","pax","phi","piu","pox","reb","rec","rei","rem","rev","rex",
  "rho","rob","rom","rue","sab","sec","sei","sel","sen","ser","sib","sim","ska","skua","skis","sol",
  "sou","sox","tae","taj","tav","tau","thae","tic","tui","tun","una","uni","upo","vav","vug","wab",
  "wad","wap","wat","wem","wig","wis","woe","wop","wos","wud","yah","yep","yon","zag","zel","zep",
  // ── 4 letters ──
  "able","ache","acid","acre","aged","aide","ally","also","arch","area","army","atom","auto","avid",
  "away","axle","back","bait","bake","bald","bale","ball","band","bane","bang","bank","bare","bark",
  "barn","base","bath","bawl","bead","beak","beam","bean","bear","beat","beck","been","beer","bell",
  "belt","bend","bent","best","bias","bike","bill","bind","bird","bite","blow","blue","blur","boar",
  "boat","body","bold","bolt","bomb","bond","bone","book","boom","boot","bore","born","boss","both",
  "bout","bowl","bred","brew","brim","bulk","bull","bump","burn","bury","bush","busy","buzz","cafe",
  "cage","cake","calf","call","calm","came","camp","cane","cape","card","care","cart","case","cash",
  "cast","cave","cell","chip","chop","cite","city","clad","clam","clan","clap","claw","clay","clip",
  "clod","clog","club","clue","coal","coat","code","coil","coin","cold","cole","colt","comb","come",
  "cone","cook","cool","cope","cord","core","cork","corn","cost","coup","cove","cozy","crab","crew",
  "crop","crow","cube","cult","curb","cure","curl","cute","damp","dare","dark","dart","dash","data",
  "date","dawn","dead","deaf","deal","dear","debt","deck","deed","deem","deep","deer","demo","dent",
  "deny","desk","dial","dice","diet","dire","dirt","disc","dish","dock","does","dome","done","doom",
  "door","dose","dove","down","doze","drag","draw","drew","drip","drop","drug","drum","dual","duck",
  "duel","dull","dumb","dump","dune","dung","dusk","dust","duty","each","earl","earn","ease","east",
  "easy","edge","edit","else","emit","envy","epic","euro","even","ever","evil","exam","exit","expo",
  "eyed","face","fact","fade","fail","fair","fake","fall","fame","fang","fare","farm","fast","fate",
  "fawn","fear","feat","feed","feel","feet","fell","felt","fern","file","fill","film","find","fine",
  "fire","firm","fish","fist","five","flag","flan","flap","flat","flaw","flea","fled","flew","flex",
  "flip","flit","flog","flow","foam","foil","fold","folk","fond","font","food","fool","foot","ford",
  "fore","fork","form","fort","foul","four","fowl","free","frog","from","fuel","full","fume","fund",
  "fury","fuse","fuss","gain","gait","gale","game","gang","gape","garb","gate","gave","gaze","gear",
  "gene","gift","gilt","give","glad","glee","glen","glib","glow","glue","glum","gnaw","goad","goal",
  "goat","goes","gold","golf","gone","good","gore","grab","gray","grew","grid","grim","grin","grip",
  "grit","grow","grub","gulf","gust","guts","hack","hail","hair","hale","half","hall","halt","hand",
  "hang","hare","harm","harp","hasp","hate","haul","have","haze","hazy","head","heal","heap","hear",
  "heat","heed","heel","heir","held","helm","help","herb","herd","here","hero","hide","high","hike",
  "hill","hilt","hind","hint","hire","hiss","hive","hold","hole","holy","home","hone","hood","hook",
  "hope","horn","hose","host","hour","howl","huge","hull","hump","hung","hunt","hurl","hurt","hush",
  "hymn","icon","idea","idle","iota","iron","isle","item","jade","jail","jake","jaws","jazz","jean",
  "jeer","jest","join","joke","jolt","jury","just","keen","keep","kept","kick","kill","kind","king",
  "kiss","kite","knee","knew","knit","knob","knot","know","lace","lack","lacy","laid","lake","lamb",
  "lame","lamp","land","lane","lank","lard","lark","lash","lass","last","late","lawn","lazy","lead",
  "leaf","leak","lean","leap","left","lend","lens","less","lest","levy","liar","lick","life","lift",
  "like","limb","lime","limp","line","link","lion","list","live","load","loaf","loan","lock","loft",
  "lone","long","look","loom","loop","lord","lore","lose","loss","lost","loud","love","luck","lump",
  "lure","lurk","lush","lust","mace","made","mail","main","make","male","mall","malt","mane","many",
  "mare","mark","mash","mask","mass","mast","mate","maze","mead","meal","mean","meat","meet","meld",
  "melt","memo","mend","menu","mere","mesh","mess","mild","mile","milk","mill","mind","mine","mint",
  "mire","miss","mist","moan","moat","mock","mode","mold","mole","molt","monk","mood","moon","moor",
  "more","moss","most","moth","move","much","mule","mull","muse","mush","must","mute","myth","nail",
  "name","navy","near","neat","neck","need","nest","news","next","nice","nine","node","none","noon",
  "norm","nose","note","noun","null","numb","oath","obey","odds","odor","okay","omen","omit","once",
  "only","onto","ooze","open","oral","orca","ours","oust","oven","over","owed","oxen","pace","pack",
  "pact","page","paid","pail","pain","pair","pale","palm","pane","park","part","pass","past","path",
  "pave","pawn","peak","peal","pear","peat","peek","peel","peer","pest","pick","pier","pike","pile",
  "pine","pink","pint","pipe","plan","play","plea","plod","plot","plow","ploy","plug","plum","plus",
  "poem","poet","poke","pole","poll","polo","pond","pool","poor","pope","pore","pork","port","pose",
  "post","pour","pray","prep","prey","prod","prop","prow","pull","pulp","pump","punk","pure","push",
  "quit","quiz","race","rack","raft","rage","raid","rail","rain","rake","ramp","rang","rank","rare",
  "rash","rate","rave","rays","read","real","reap","rear","reed","reef","reel","rein","rely","rent",
  "rest","rice","rich","ride","rift","rile","rill","rind","ring","riot","ripe","rise","risk","road",
  "roam","roar","robe","rock","rode","role","roll","roof","room","root","rope","rose","rosy","rout",
  "rove","rude","ruin","rule","rump","rung","rush","rust","sack","safe","sage","said","sail","sake",
  "sale","salt","same","sand","sane","sang","sank","sash","save","scan","scar","seal","seam","sear",
  "seat","sect","seed","seek","seem","seen","self","sell","send","sent","shed","shin","ship","shoe",
  "shoo","shop","shot","show","shut","sick","side","sift","sigh","sign","silk","silo","silt","sing",
  "sink","sire","site","size","skit","slab","slag","slam","slap","slat","slaw","slay","sled","slew",
  "slid","slim","slit","slob","slot","slow","slug","slum","smog","snap","snip","snob","snow","snub",
  "snug","soak","soap","soar","sock","soda","sofa","soft","soil","sold","sole","some","song","soon",
  "sore","sort","soul","soup","sour","span","spar","spec","sped","spin","spit","spot","spry","spur",
  "stab","stag","star","stay","stem","step","stew","stir","stop","stub","stud","stun","such","suck",
  "suit","sulk","sump","sung","sunk","sure","surf","swan","swap","swim","swum","tack","tact","tail",
  "take","tale","talk","tall","tame","tang","tank","tape","tart","task","taxi","team","tear","tech",
  "tell","tend","tent","term","test","text","than","that","them","then","they","thin","thud","thus",
  "tick","tide","tidy","tied","tier","tile","till","tilt","time","tine","tiny","tire","toad","toil",
  "told","toll","tomb","tone","took","tool","tops","tore","torn","toss","tour","town","trap","tray",
  "tree","trek","trim","trio","trip","trod","trot","true","tube","tuck","tuft","tuna","tune","turf",
  "turn","tusk","twin","type","ugly","undo","unit","unto","upon","urge","used","user","vain","vale",
  "vane","vary","vase","vast","veil","vein","vent","verb","very","vest","veto","vice","view","vile",
  "vine","void","volt","vote","wade","wage","wail","wait","wake","walk","wall","wand","want","ward",
  "warm","warn","warp","wart","wary","wash","wasp","wave","wavy","waxy","weak","wean","wear","weed",
  "week","weep","weld","well","went","were","west","what","when","whim","whip","whom","wick","wide",
  "wife","wild","will","wilt","wily","wind","wine","wing","wink","wipe","wire","wise","wish","wisp",
  "with","woke","wolf","womb","wood","woof","wool","word","wore","work","worm","worn","wove","wrap",
  "wren","writ","yard","yarn","year","yell","your","zeal","zero","zinc","zone","zoom",
  // ── 5 letters ──
  "abort","about","above","abuse","acute","added","admit","adopt","adult","after","again","agent",
  "agile","aging","agree","ahead","aimed","aisle","alarm","album","alert","alien","align","alike",
  "alive","allow","alloy","alone","along","alter","amaze","amber","ample","angel","anger","angle",
  "angry","ankle","annex","anvil","apart","apple","apply","arena","argue","arise","armor","aroma",
  "arrow","aside","asset","atlas","attic","avoid","awake","award","aware","awful","badge","baron",
  "basic","basin","basis","batch","beach","beard","beast","began","begin","below","bench","berry",
  "birth","black","blade","blame","bland","blank","blast","blaze","bleak","bleed","blend","bless",
  "blind","bliss","block","bloom","blown","bluff","blunt","board","boast","bonus","boost","booth",
  "bound","brain","brake","brand","brass","brave","bread","break","breed","brick","bride","brief",
  "bring","brink","broad","broke","brook","broom","brown","brush","budge","build","built","bunch",
  "burst","buyer","cabin","cable","camel","candy","carry","catch","cause","cedar","chain","chair",
  "chalk","champ","chant","chaos","charm","chart","chase","cheap","cheat","check","cheek","cheer",
  "chess","chest","chief","child","chill","china","choir","chord","chunk","civic","civil","claim",
  "clamp","clash","clasp","class","clean","clear","clerk","click","cliff","climb","cling","cloak",
  "clock","clone","close","cloth","cloud","clown","coach","coast","comet","comic","coral","count",
  "court","cover","crack","craft","crane","crash","crawl","crazy","cream","crest","crime","crisp",
  "cross","crowd","crown","cruel","crush","cubic","curve","cycle","dairy","dance","datum","dealt",
  "decay","decor","decoy","delta","dense","depot","depth","derby","devil","diary","dirty","dodge",
  "donor","doubt","dough","draft","drain","drama","drank","drape","drawn","dream","dress","dried",
  "drift","drill","drink","drive","drone","drown","drunk","dryer","dummy","dusty","dwarf","dwell",
  "dying","eager","eagle","early","earth","eight","elder","elect","elite","email","empty","enact",
  "enemy","enjoy","enter","entry","equal","equip","erect","error","essay","ethic","event","every",
  "evict","exact","exalt","excel","exile","exist","extra","fable","facet","fairy","faith","false",
  "fault","favor","feast","fence","ferry","fetch","fever","fiber","field","fifty","fight","final",
  "flame","flank","flash","flask","fleet","flesh","flick","float","flock","flood","floor","flora",
  "flour","fluid","flush","flute","focal","focus","force","forge","forum","found","frame","frank",
  "fraud","freak","fresh","front","frost","froze","fruit","giant","given","gleam","glide","globe",
  "gloom","glory","gloss","glove","grace","grade","grain","grand","grant","grape","graph","grasp",
  "grass","grave","graze","great","greed","green","greet","grief","grill","grind","groan","groom",
  "gross","group","grove","growl","grown","guard","guess","guest","guide","guild","guilt","guise",
  "habit","happy","harsh","haunt","haven","heart","heavy","hence","horse","hound","house","human",
  "humor","ideal","image","imply","index","inner","input","irony","ivory","jewel","joint","joker",
  "judge","juice","juicy","knock","known","label","labor","large","laser","latch","later","laugh",
  "layer","learn","lease","ledge","legal","lemon","level","lever","light","limit","linen","lofty",
  "logic","loose","lover","lower","loyal","lucky","lunar","lunch","lying","magic","major","maker",
  "manor","maple","march","marry","marsh","match","mayor","means","media","mercy","merge","merit",
  "metal","meter","might","minor","minus","mirth","model","money","month","moral","motor","motto",
  "mount","mouse","mouth","movie","music","naive","nerve","never","night","noble","noise","north",
  "noted","novel","nurse","occur","ocean","olive","onset","opera","orbit","order","organ","other",
  "outer","owner","oxide","pagan","paint","panel","panic","paper","party","pasta","patch","pause",
  "peace","pearl","pedal","penny","phase","phone","photo","piano","piece","pilot","pinch","pitch",
  "pixel","pizza","place","plain","plane","plant","plate","plaza","plead","pluck","plumb","plume",
  "plump","point","polar","pound","power","press","price","pride","prime","print","prior","prize",
  "probe","prone","proof","prose","proud","prove","psalm","pulse","punch","pupil","purse","queen",
  "query","quest","queue","quick","quiet","quota","quote","radar","radio","raise","rally","ranch",
  "range","rapid","ratio","razor","reach","react","ready","realm","rebel","reign","relax","repay",
  "reply","rider","ridge","rifle","right","rigid","rival","river","robin","robot","rocky","rouge",
  "rough","round","route","royal","ruins","ruler","rural","saint","salad","salon","sandy","sauce",
  "scale","scare","scene","scent","scope","score","scout","scrap","serve","seven","shade","shaft",
  "shake","shall","shame","shape","share","shark","sharp","shave","shawl","shear","sheer","sheet",
  "shelf","shell","shift","shine","shirt","shock","shoot","shore","short","shout","shove","shown",
  "shrub","sight","sigma","since","sixty","skill","skull","slash","slate","slave","sleep","slice",
  "slide","slope","small","smart","smell","smile","smoke","snake","solar","solid","solve","sorry",
  "sound","south","space","spare","spark","speak","spear","speed","spell","spend","spent","spice",
  "spike","spine","split","spoke","spoon","sport","spray","squad","stack","staff","stage","stain",
  "stair","stake","stale","stall","stamp","stand","stare","stark","start","state","stave","steak",
  "steal","steam","steel","steep","steer","stern","stick","stiff","still","sting","stock","stole",
  "stone","stood","stool","store","storm","story","stout","stove","strap","straw","stray","strip",
  "stuck","study","stuff","style","sugar","suite","sunny","super","surge","swamp","swear","sweat",
  "sweep","sweet","swept","swift","swing","swirl","sword","swore","sworn","swung","table","taste",
  "teach","teeth","tempo","tenth","theme","thick","thief","thing","think","third","thorn","those",
  "three","threw","throw","thumb","tight","timer","tired","title","toast","token","total","touch",
  "tough","towel","tower","toxic","trace","track","trade","trail","train","trait","trash","treat",
  "trend","trial","tribe","trick","tried","troop","truck","truly","trump","trunk","trust","truth",
  "tumor","tuner","twice","twist","ultra","uncle","under","union","unite","unity","until","upper",
  "upset","urban","usage","usual","utter","valid","value","vault","venue","verse","vigor","viral",
  "virus","visit","vital","vivid","vocal","voice","voter","waist","waste","watch","water","weary",
  "weave","wedge","weigh","weird","whale","wheat","wheel","where","which","while","white","whole",
  "whose","widow","width","witch","woman","world","worry","worse","worst","worth","would","wound",
  "wrath","wrote","yield","young","youth",
  // ── 6+ letters ──
  "abroad","absorb","accent","accept","access","accord","across","action","active","actual","adjust",
  "admire","advent","advise","affirm","afford","agenda","almost","amount","anchor","animal","annual",
  "answer","anyway","appeal","appear","archer","arrest","arrive","artist","aspect","assert","assign",
  "assist","assume","attack","attain","attend","august","author","autumn","avenue","awaken","backup",
  "ballet","ballot","banana","banker","banner","barely","barrel","basket","battle","beacon","beauty",
  "become","before","behalf","behave","behind","belong","beside","betray","better","beyond","bishop",
  "bitter","blanch","blouse","border","borrow","bounce","branch","breach","breast","breath","bridge",
  "bright","broken","broker","bronze","bruise","bubble","bucket","budget","buffet","bundle","burden",
  "bureau","burner","button","bypass","candle","canvas","carbon","career","carpet","casual","cattle",
  "cement","census","center","chance","change","charge","cheese","chosen","church","circle","clause",
  "client","climax","clinic","closet","coarse","coffee","column","combat","comedy","commit","common",
  "compel","comply","convey","cookie","corner","costly","cotton","county","couple","course","cousin",
  "create","credit","crisis","cruise","custom","damage","danger","dealer","debate","decade","defeat",
  "defend","define","degree","demand","denial","depart","deploy","deputy","derive","desert","design",
  "desire","detail","detect","device","devote","dialog","differ","digest","dinner","direct","divide",
  "divine","domain","double","dozens","dragon","drawer","driver","during","eating","editor","effect",
  "effort","eighth","emerge","empire","enable","endure","energy","engage","engine","enough","ensure",
  "entire","equity","escape","evolve","exceed","except","excuse","expand","expect","expert","export",
  "expose","extend","extent","fabric","facing","factor","fairly","fallen","family","famous","farmer",
  "father","fellow","female","figure","filter","finale","finger","fiscal","flavor","flight","flower",
  "folder","follow","forbid","forest","forget","formal","former","foster","fourth","freeze","frenzy",
  "friend","frozen","fulfil","gallon","garden","garlic","gather","gender","gentle","gifted","ginger",
  "global","golden","gospel","govern","gravel","ground","growth","guitar","hardly","hatred","hazard",
  "health","heaven","height","herald","hidden","holder","hollow","honest","honour","horrid","horror",
  "hosted","hunger","hunter","hybrid","ignore","immune","impact","import","impose","income","indeed",
  "indoor","infant","inform","injure","injury","inland","inmate","insect","insert","inside","insist",
  "insure","intact","intend","intent","invent","invest","island","jacket","jargon","jersey","jungle",
  "junior","kidney","knight","ladder","lambda","latest","latter","launch","lawyer","layout","leader",
  "league","length","lessen","lesson","letter","likely","linear","linger","liquid","listen","litter",
  "little","lively","locker","lonely","lovely","luxury","magnet","maiden","mainly","manage","manner",
  "manual","marble","margin","marine","marker","market","marrow","master","matter","medium","member",
  "memoir","memory","mental","mentor","merely","merger","method","metric","middle","mingle","mirror",
  "mobile","modern","modest","modify","moment","mostly","mother","motion","motive","moving","murder",
  "muscle","museum","mutual","myriad","namely","narrow","nation","native","nature","nearby","nearly",
  "needle","nickel","ninety","nobody","normal","notice","notion","number","object","obtain","occupy",
  "offend","office","online","oppose","option","orange","ordeal","origin","outfit","outlet","output",
  "palace","parade","parent","parish","partly","patent","patrol","patron","people","pepper","period",
  "permit","person","phrase","pillar","pirate","placed","planet","player","please","pledge","plenty",
  "plunge","pocket","poetry","poison","police","policy","polish","polite","prefer","prayer","priest",
  "prison","profit","prompt","proper","punish","purple","pursue","puzzle","racial","racism","racist",
  "random","rarely","rather","rating","reason","recall","recent","record","reduce","reform","refuse",
  "regard","regime","region","regret","reject","relate","relief","remain","remedy","remote","remove",
  "render","rental","repair","repeat","report","rescue","resent","resist","resort","result","resume",
  "retail","retain","retire","return","reveal","review","revolt","reward","rhythm","ribbon","riding",
  "ritual","robust","rocket","roster","ruling","rumour","runner","rustic","sacred","safari","salary",
  "salmon","sample","saving","school","screen","script","search","season","second","secret","sector",
  "secure","seldom","select","seller","senior","series","sermon","settle","severe","shadow","shield",
  "shorts","should","shower","shrink","signal","silent","silver","simple","simply","singer","single",
  "sister","sketch","slight","slowly","smooth","sneeze","solemn","solely","source","speech","sphere",
  "spider","spirit","splash","spread","spring","square","stable","stance","statue","status","steady",
  "strain","strand","stream","street","stress","strict","stride","strike","string","stroke","strong",
  "struck","studio","submit","suburb","sudden","suffer","summer","summit","superb","supply","surely",
  "survey","switch","symbol","tackle","talent","target","temple","tenant","tender","tenure","terror",
  "thanks","thirty","thorny","thrill","thrive","throne","thrust","ticket","timber","tissue","toward",
  "tragic","travel","treaty","tribal","trophy","tunnel","turkey","twelve","twenty","unfair","unfold",
  "unique","united","unlike","unveil","update","uphold","urgent","useful","valley","vanish","vendor",
  "verbal","verify","vessel","victim","viewer","violet","vision","visual","volume","walker","wander",
  "warmth","wealth","weapon","weekly","wholly","wicked","widely","window","winner","winter","wisdom",
  "within","wonder","worker","worthy","writer","yellow","abandon","ability","absence","absolve",
  "abstain","academy","account","achieve","acquire","address","advance","adverse","airline","alcohol",
  "algebra","already","ambient","ancient","another","anxiety","anxious","anybody","anytime","apology",
  "applaud","applied","arrange","arrival","article","assault","attempt","auction","audible","average",
  "balance","balloon","banking","bargain","barrier","battery","bearing","bedroom","beneath","benefit",
  "besides","billion","blanket","blossom","brother","cabinet","caliber","calling","capable","capital",
  "captain","capture","cardiac","caution","central","century","certain","chamber","chapter","charity",
  "checked","chicken","chronic","circuit","citizen","classic","climate","closing","cluster","coating",
  "collect","college","comfort","command","comment","company","compare","compete","complex","compose",
  "compute","concede","concept","concern","conduct","confess","confide","confirm","confuse","connect",
  "consent","consist","consult","contact","contain","content","contest","context","control","convert",
  "correct","council","counter","country","courage","creator","cricket","cruelty","crystal","culture",
  "current","curtain","custody","customs","cutting","dealing","decline","default","defense","deficit",
  "deliver","density","deposit","derived","descent","deserve","desktop","despite","destroy","develop",
  "devoted","digital","display","dispose","dispute","distant","disturb","diverse","dynasty","earning",
  "eastern","economy","edition","educate","elderly","elected","elegant","element","embrace","emotion",
  "emperor","endless","enforce","engaged","enhance","episode","essence","eternal","evening","evident",
  "exactly","examine","example","execute","exhibit","expense","explain","exploit","explore","extreme",
  "factory","failure","fashion","fatigue","feature","federal","fiction","finance","firearm","fitness",
  "flatten","foreign","forever","formula","fortune","forward","founder","freight","funding","further",
  "gallery","gateway","general","genuine","gesture","glimpse","gradual","granite","graphic","gravity",
  "grocery","growing","habitat","halfway","handful","hanging","harbour","healthy","heavily","helpful",
  "herself","himself","highway","history","holiday","horizon","hormone","hostile","housing","however",
  "hundred","hunting","ideally","illegal","illness","imagine","immense","impulse","include","indices",
  "inquire","insight","inspect","install","instead","intense","interim","invalid","involve","isolate",
  "journal","journey","justice","justify","kitchen","landing","lasting","leading","learned","leather",
  "lecture","leisure","lending","liberal","liberty","licence","limited","lightly","literal","locally",
  "logical","loyalty","machine","mailbox","mandate","mankind","mansion","massive","meaning","measure",
  "medical","meeting","mention","message","militia","million","mineral","minimum","miracle","missile",
  "mission","mixture","monitor","monthly","morning","mounted","mystery","narrate","natural","neglect",
  "neither","network","neutral","notable","nothing","novelty","nuclear","nurture","obesity","obliged",
  "obscure","observe","obvious","offense","officer","ongoing","opinion","organic","outcome","outdoor",
  "outlook","outside","overall","overlap","oversee","pacific","painful","painter","partial","partner",
  "passage","passive","pathway","patient","pattern","penalty","pending","pension","percent","perfect",
  "perform","persist","phoenix","pioneer","plastic","playful","pointer","polling","popular","portion",
  "portray","poverty","predict","premium","prepare","present","preside","prevent","primary","privacy",
  "private","problem","proceed","process","produce","product","profile","program","project","promise",
  "promote","prosper","protect","protein","protest","provide","publish","pursuit","qualify","quarter",
  "radical","readily","reality","receipt","receive","recover","reflect","refugee","regular","rejoice",
  "related","release","reliant","remains","removal","replace","replica","request","require","reserve",
  "resolve","respect","respond","restore","retreat","revenue","reverse","revival","routine","royalty",
  "sailing","satisfy","scandal","scatter","scholar","scratch","section","segment","seizure","serious",
  "service","session","several","shelter","shining","silence","similar","sincere","sitting","smoking",
  "society","soldier","somehow","speaker","special","sponsor","squeeze","stadium","standby","stellar",
  "storage","strange","stretch","subject","subsidy","success","suggest","summary","sunrise","support",
  "suppose","supreme","surface","surgeon","surplus","survive","suspect","suspend","sustain","tactics",
  "teacher","tension","therapy","thermal","thought","through","tobacco","tonight","tourist","towards",
  "tragedy","trigger","trouble","trustee","unclear","undergo","unified","uniform","unusual","upgrade",
  "vaguely","venture","verdict","veteran","victory","village","violate","violent","visible","waiting",
  "warfare","warming","warrant","warrior","weather","website","wedding","weekend","welcome","welfare",
  "western","whether","whisper","whoever","willing","winning","without","witness","worried","worship",
  "written","abstract","academic","accurate","actually","addition","adequate","advanced","advocate",
  "affected","alliance","although","ambition","amounted","analysis","ancestor","announce","anything",
  "anywhere","apparent","appetite","approach","approval","argument","assembly","assuming","athletic",
  "attached","attorney","audience","bachelor","backbone","backward","bacteria","balanced","bankrupt",
  "baseball","bathroom","becoming","behavior","believed","birthday","boundary","breaking","breeding",
  "bringing","building","bulletin","campaign","capacity","catching","category","cautious","champion",
  "changing","chapters","charming","chemical","children","choosing","circular","civilian","climbing",
  "clinical","coaching","cocktail","collapse","colonial","comeback","commerce","commonly","communal",
  "complete","compound","computer","conclude","concrete","conflict","confront","congress","conquest",
  "consider","constant","consumer","contempt","continue","contract","contrast","converge","convince",
  "corridor","coverage","creation","creative","creature","criminal","critical","crossing","cultural",
  "currency","customer","database","daughter","deadline","deciding","decisive","decrease","defeated",
  "definite","delegate","delicate","delivery","describe","designer","detailed","detector","dialogue",
  "diameter","dinosaur","diplomat","directed","directly","director","disabled","disaster","discrete",
  "disorder","dispatch","displace","disposal","distance","distinct","district","doctrine","document",
  "dominant","dominate","doubtful","downfall","download","downtown","dramatic","duration","dynamics",
  "earnings","economic","educated","election","elegance","eligible","emission","emphasis","employed",
  "employee","employer","endeavor","enduring","engaging","engineer","enormous","entirely","entitled",
  "entrance","envelope","equality","equipped","estimate","evaluate","evidence","everyday","everyone",
  "exchange","exciting","exercise","existing","expanded","expedite","explicit","extended","external",
  "fabulous","facility","familiar","favorite","feasible","featured","feedback","festival","fiercely",
  "fighting","finalist","flexible","floating","folklore","footstep","forecast","foremost","formerly",
  "fortress","fourteen","fraction","fragment","frequent","frontier","function","gambling","generate",
  "generous","genetics","genocide","goodness","gorgeous","governor","graceful","graduate","grateful",
  "guardian","guidance","handsome","hardware","headline","heritage","homepage","homework","honestly",
  "hospital","humility","hydrogen","identify","ideology","ignorant","illusion","imagined","impacted",
  "implicit","imported","imposing","improved","incident","included","increase","indicate","indirect",
  "industry","infamous","inferior","infinite","informal","informed","inherent","innocent","inspired",
  "integral","intended","interact","interest","interior","internal","interval","intimate","invasion",
  "inventor","involved","isolated","judgment","junction","keyboard","landlord","language","latitude",
  "laughter","lawmaker","learning","lifetime","likewise","literary","location","magnetic","maintain",
  "majority","managing","manifest","marathon","marginal","marriage","massacre","material","maximize",
  "mechanic","medicine","medieval","membrane","memorial","merchant","midnight","militant","military",
  "minimize","minister","minority","moderate","momentum","monetary","monopoly","moreover","mortgage",
  "mountain","movement","multiple","multiply","murderer","mutation","national","navigate","negative",
  "neighbor","nominate","nonsense","normally","northern","notation","notebook","numerous","obstacle",
  "occasion","offering","official","offshore","omission","openness","opponent","opposite","optimism",
  "optional","ordinary","organism","original","orthodox","outbreak","outright","overcome","overlook",
  "overtime","overview","painting","parallel","paranoid","parental","particle","partisan","partners",
  "password","patience","peaceful","peculiar","perceive","personal","persuade","petition","physical",
  "pipeline","platform","pleasant","pleasure","polished","politics","populate","portrait","position",
  "positive","possible","possibly","powerful","practice","precious","predator","pregnant","premiere",
  "prepared","presence","preserve","pressing","pressure","previous","printing","priority","probable",
  "probably","producer","profound","progress","prohibit","prompted","properly","proposal","proposed",
  "prospect","protocol","province","provoked","publicly","purchase","pursuing","quantity","quarters",
  "question","rational","reaction","readable","reasoned","received","recently","recovery","reducing",
  "referral","refugees","regarded","regional","register","regulate","relation","relative","relevant",
  "religion","reliance","remember","renowned","repeated","reported","reporter","republic","required",
  "research","resident","resigned","resolved","resource","response","restless","restored","restrict",
  "retailer","revealed","reversal","rhetoric","romantic","sampling","sanction","scenario","schedule",
  "scrutiny","seasonal","security","selected","semester","sentence","separate","sequence","sergeant",
  "severely","shipping","shortage","shoulder","sidewalk","simplify","singular","situated","skeptics",
  "sleeping","slightly","snapshot","software","solution","somebody","somewhat","southern","speaking",
  "specific","specimen","spelling","spending","sporting","spurring","squarely","standard","standing",
  "startled","steadily","stepping","stimulus","stopping","straight","stranger","strategy","strength",
  "striking","strongly","struggle","stunning","suburban","suddenly","sufferer","suitable","superior",
  "supplier","supposed","surprise","surround","survival","suspense","symbolic","sympathy","syndrome",
  "tailored","teaching","tendency","terminal","terrible","terrific","textbook","thankful","theology",
  "thinking","thousand","thriller","together","tomorrow","touching","township","tracking","training",
  "transfer","treasure","treating","trillion","troubled","tungsten","turnover","ultimate","umbrella",
  "undercut","underway","universe","unlikely","unlocked","upstairs","validate","valuable","variable",
  "variance","violated","violence","volatile","weakness","whatever","whenever","wherever","wildfire",
  "withdraw","woodland","workshop","yearbook","yesterday","abandoned","abolition","abundance","academic",
  "accidental","accompany","accomplish","accountant","accurately","accusation","achievement","acidic",
  "activation","adaptation","adjustment","admirable","admiration","adolescent","advancement","adventure",
  "affection","aftermath","aggressive","allocation","allowance","ambassador","ammunition","appearance",
  "applicable","appreciate","arbitrary","architect","aristocrat","artificial","assessment","assistance",
  "atmosphere","attachment","attentive","attraction","automotive","background","biological","birthplace",
  "brilliance","broadening","capability","captivating","celebration","challenging","citizenship",
  "coefficient","collection","commitment","community","compatible","complexity","conclusion","conscience",
  "consequent","consistent","constantly","contention","contractor","controller","cooperative","corporate",
  "correction","creativity","cumulative","dedication","deliberate","democratic","development","dictionary",
  "difficulty","diplomatic","disability","discipline","discussion","disrespect","disruption","diversify",
  "divinity","domination","elimination","empowerment","engagement","enthusiasm","environment","equation",
  "evaluation","expectation","expedition","experience","explanation","exploration","facilitate","flexibility",
  "foundation","friendship","functional","generosity","geographic","governance","graciously","graduation",
  "gratefully","groundwork","guidelines","hardworking","historical","horizontal","hypothesis","imagination",
  "improvement","integration","interaction","interpretation","investment","knowledge","leadership",
  "limitation","management","measurable","meditation","motivation","nationwide","negotiation","networking",
  "obligation","occupation","opportunity","organization","orientation","partnership","performance",
  "perspective","phenomenon","philosophy","population","probability","professional","progression",
  "recognition","reliability","remarkable","resolution","revolutionary","significance","substantial",
  "technology","understanding","utilization","validation","verification","victorious","vulnerability",
]);

// ─── DICTIONARY LOOKUP ────────────────────────────────────
const DICTIONARIES: Record<Lang, Set<string>> = { it: IT_WORDS, en: EN_WORDS };

// Carica il dizionario italiano esteso (~240k parole) in modo lazy.
// Il file viene caricato come chunk separato da Vite: non pesa sul bundle principale.
let itExtendedLoaded: Promise<void> | null = null;
function loadItalianDictionary(): Promise<void> {
  if (itExtendedLoaded) return itExtendedLoaded;
  itExtendedLoaded = import("@/data/italian-words.json")
    .then((mod) => {
      const words = (mod.default ?? mod) as string[];
      for (const w of words) IT_WORDS.add(w);
    })
    .catch((err) => {
      console.warn("[WordHunt] dizionario italiano esteso non caricato:", err);
    });
  return itExtendedLoaded;
}

// Avvia il caricamento al primo import del modulo
if (typeof window !== "undefined") {
  loadItalianDictionary();
}

function isValidWord(word: string, lang: Lang): boolean {
  return word.length >= 3 && DICTIONARIES[lang].has(word.toLowerCase());
}


// ─── GRID GENERATION ──────────────────────────────────────
function weightedRandomLetter(lang: Lang): string {
  const config = LETTER_CONFIG[lang];
  const totalWeight = config.weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * totalWeight;
  for (let i = 0; i < config.letters.length; i++) {
    r -= config.weights[i];
    if (r <= 0) return config.letters[i];
  }
  return config.letters[config.letters.length - 1];
}

function getLetterPoints(letter: string, lang: Lang): number {
  return LETTER_CONFIG[lang].points[letter.toUpperCase()] || 1;
}

function generateGrid(size: GridSize, lang: Lang): Cell[][] {
  const grid: Cell[][] = [];
  for (let r = 0; r < size; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < size; c++) {
      const letter = weightedRandomLetter(lang);
      row.push({
        row: r,
        col: c,
        letter,
        points: getLetterPoints(letter, lang),
      });
    }
    grid.push(row);
  }
  return grid;
}

// ─── PATHFINDING: Find all valid words on the grid ────────
function getAdjacentCells(
  row: number,
  col: number,
  size: number
): [number, number][] {
  const adj: [number, number][] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        adj.push([nr, nc]);
      }
    }
  }
  return adj;
}

function isAdjacent(
  r1: number,
  c1: number,
  r2: number,
  c2: number
): boolean {
  return Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1 && !(r1 === r2 && c1 === c2);
}

// Build a trie from dictionary for efficient prefix checking
class TrieNode {
  children: Map<string, TrieNode> = new Map();
  isEnd = false;
}

function buildTrie(words: Set<string>): TrieNode {
  const root = new TrieNode();
  for (const word of words) {
    let node = root;
    for (const ch of word.toUpperCase()) {
      if (!node.children.has(ch)) {
        node.children.set(ch, new TrieNode());
      }
      node = node.children.get(ch)!;
    }
    node.isEnd = true;
  }
  return root;
}

function findAllWords(
  grid: Cell[][],
  lang: Lang
): Map<string, [number, number][]> {
  const size = grid.length;
  const trie = buildTrie(DICTIONARIES[lang]);
  const found = new Map<string, [number, number][]>();

  function dfs(
    r: number,
    c: number,
    node: TrieNode,
    path: [number, number][],
    visited: Set<string>,
    word: string
  ) {
    const letter = grid[r][c].letter;
    const nextNode = node.children.get(letter);
    if (!nextNode) return;

    const newWord = word + letter;
    const newPath = [...path, [r, c] as [number, number]];
    const key = `${r},${c}`;
    visited.add(key);

    if (nextNode.isEnd && newWord.length >= 3 && !found.has(newWord)) {
      found.set(newWord, newPath);
    }

    for (const [nr, nc] of getAdjacentCells(r, c, size)) {
      const nk = `${nr},${nc}`;
      if (!visited.has(nk)) {
        dfs(nr, nc, nextNode, newPath, visited, newWord);
      }
    }

    visited.delete(key);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      dfs(r, c, trie, [], new Set(), "");
    }
  }

  return found;
}

// ─── SCORING ──────────────────────────────────────────────
function calculateWordScore(word: string, lang: Lang): number {
  let base = 0;
  for (const ch of word.toUpperCase()) {
    base += LETTER_CONFIG[lang].points[ch] || 1;
  }
  // Length bonus multiplier
  const lengthMultiplier =
    word.length <= 3 ? 1 :
    word.length === 4 ? 1.5 :
    word.length === 5 ? 2 :
    word.length === 6 ? 3 :
    word.length === 7 ? 4 : 5;
  return Math.round(base * lengthMultiplier);
}

// ─── PERSISTENCE ──────────────────────────────────────────
const STORAGE_KEY = "wordhunt_records";
const WORDHUNT_STATE_LS = "wordhuntSavedGame";

interface WordHuntSaved {
  lang: Lang;
  gridSize: GridSize;
  timeOption: TimeOption;
  phase: "playing";
  grid: Cell[][];
  foundWords: FoundWord[];
  score: number;
  timeLeft: number;
}

function loadRecords(): Records {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { bestScore: {}, longestWord: {}, sessions: [] };
}

function saveRecords(records: Records) {
  // Local write is immediate; the cloud copy keeps records in sync across devices.
  persist(STORAGE_KEY, PREF_KEYS.wordHuntRecords, records);
}

async function hydrateRecords(local: Records): Promise<Records> {
  return hydrate<Records>(
    STORAGE_KEY,
    PREF_KEYS.wordHuntRecords,
    local,
    v => !v || (Object.keys(v.bestScore ?? {}).length === 0 && (v.sessions ?? []).length === 0),
  );
}

function getRecordKey(lang: Lang, gridSize: GridSize, time: TimeOption): string {
  return `${lang}_${gridSize}_${time ?? "inf"}`;
}

// ─── GAME STATES ──────────────────────────────────────────
type GamePhase = "menu" | "playing" | "results";

// ─── MAIN COMPONENT ───────────────────────────────────────
const WordHunt: React.FC = () => {
  // Settings
  const [lang, setLang] = useState<Lang>("it");
  const [gridSize, setGridSize] = useState<GridSize>(4);
  const [timeOption, setTimeOption] = useState<TimeOption>(4);
  const [phase, setPhase] = useState<GamePhase>("menu");

  // Game state
  const [grid, setGrid] = useState<Cell[][]>([]);
  const [allValidWords, setAllValidWords] = useState<Map<string, [number, number][]>>(new Map());
  const [foundWords, setFoundWords] = useState<FoundWord[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [selectedPath, setSelectedPath] = useState<[number, number][]>([]);
  const [currentWord, setCurrentWord] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState<{ msg: string; type: "ok" | "err" | "" }>({ msg: "", type: "" });
  const [showRecords, setShowRecords] = useState(false);
  const [records, setRecords] = useState<Records>(loadRecords);

  // Pull the account-wide records so they follow the user across devices
  useEffect(() => {
    let alive = true;
    hydrateRecords(loadRecords())
      .then(merged => { if (alive) setRecords(merged); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  // ── Salvataggio/ripristino della partita in corso (locale + cloud) ────────
  // Chiudendo con il tasto Home la partita non si perde: al rientro riprende
  // esattamente da dove era rimasta.
  const stateHydrated = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = readLocal<WordHuntSaved | null>(WORDHUNT_STATE_LS, null);
      const saved = await hydrate<WordHuntSaved | null>(
        WORDHUNT_STATE_LS,
        PREF_KEYS.wordHuntState,
        local,
        v => !v || v.phase !== "playing" || !v.grid?.length,
      );
      if (cancelled) return;
      if (saved?.phase === "playing" && saved.grid?.length) {
        setLang(saved.lang);
        setGridSize(saved.gridSize);
        setTimeOption(saved.timeOption);
        setGrid(saved.grid);
        setFoundWords(saved.foundWords ?? []);
        setScore(saved.score ?? 0);
        setTimeLeft(saved.timeLeft);
        setPhase("playing");
        // Le parole valide non vengono salvate (troppo pesanti): le ricalcoliamo.
        if (saved.lang === "it") await loadItalianDictionary();
        if (cancelled) return;
        setAllValidWords(findAllWords(saved.grid, saved.lang));
      }
      stateHydrated.current = true;
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!stateHydrated.current) return;
    if (phase === "playing" && grid.length) {
      persist<WordHuntSaved>(WORDHUNT_STATE_LS, PREF_KEYS.wordHuntState, {
        lang, gridSize, timeOption, phase, grid, foundWords, score, timeLeft,
      });
    } else {
      persist<WordHuntSaved | null>(WORDHUNT_STATE_LS, PREF_KEYS.wordHuntState, null);
    }
  }, [phase, grid, foundWords, score, timeLeft, lang, gridSize, timeOption]);


  const gridRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cellRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // ── Compute cell size based on grid ──
  const cellSize = gridSize === 4 ? 72 : gridSize === 5 ? 60 : 50;
  const gap = 6;

  // ── Start game ──
  const startGame = useCallback(async () => {
    if (lang === "it") {
      await loadItalianDictionary();
    }
    const newGrid = generateGrid(gridSize, lang);
    setGrid(newGrid);
    setFoundWords([]);
    setScore(0);
    setSelectedPath([]);
    setCurrentWord("");
    setIsDragging(false);
    setFeedback({ msg: "", type: "" });
    setPhase("playing");

    if (timeOption !== null) {
      setTimeLeft(timeOption * 60);
    } else {
      setTimeLeft(-1); // unlimited
    }

    // Find all valid words in background
    setTimeout(() => {
      const words = findAllWords(newGrid, lang);
      setAllValidWords(words);
    }, 0);
  }, [gridSize, lang, timeOption]);


  // ── Timer ──
  useEffect(() => {
    if (phase !== "playing") return;
    if (timeLeft === -1) return; // unlimited

    if (timeLeft <= 0 && phase === "playing") {
      endGame();
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, timeLeft === -1]); // eslint-disable-line

  useEffect(() => {
    if (timeLeft === 0 && phase === "playing" && timeOption !== null) {
      endGame();
    }
  }, [timeLeft]); // eslint-disable-line

  // ── Mobile: scroll grid into upper half when playing starts ──
  useEffect(() => {
    if (phase !== "playing") return;
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    requestAnimationFrame(() => {
      const el = gridRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const target = window.innerHeight * 0.18;
      const delta = rect.top - target;
      if (Math.abs(delta) > 8) window.scrollBy({ top: delta, behavior: "smooth" });
    });
  }, [phase]);

  // ── End game ──
  const endGame = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase("results");

    // Save session
    const longest = foundWords.reduce(
      (best, fw) => (fw.word.length > best.length ? fw.word : best),
      ""
    );
    const session: GameSession = {
      id: Date.now().toString(),
      date: new Date().toLocaleString("it-IT"),
      lang,
      gridSize,
      timeOption,
      score,
      wordsFound: foundWords.length,
      longestWord: longest,
      words: foundWords.map((fw) => fw.word),
    };

    const newRecords = { ...records };
    const key = getRecordKey(lang, gridSize, timeOption);

    if (!newRecords.bestScore[key] || score > newRecords.bestScore[key]) {
      newRecords.bestScore[key] = score;
    }
    if (
      !newRecords.longestWord[key] ||
      longest.length > (newRecords.longestWord[key]?.length || 0)
    ) {
      newRecords.longestWord[key] = longest;
    }
    newRecords.sessions = [session, ...newRecords.sessions].slice(0, 50);

    setRecords(newRecords);
    saveRecords(newRecords);
  }, [foundWords, score, lang, gridSize, timeOption, records]);

  // ── Feedback flash ──
  const showFeedback = (msg: string, type: "ok" | "err") => {
    if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
    setFeedback({ msg, type });
    feedbackTimeout.current = setTimeout(() => setFeedback({ msg: "", type: "" }), 1200);
  };

  // ── Submit word ──
  const submitWord = useCallback(() => {
    if (currentWord.length < 3) {
      showFeedback("Min 3 lettere", "err");
      setSelectedPath([]);
      setCurrentWord("");
      return;
    }

    const wordUpper = currentWord.toUpperCase();
    const wordLower = currentWord.toLowerCase();

    // Check if already found
    if (foundWords.some((fw) => fw.word.toUpperCase() === wordUpper)) {
      showFeedback("Già trovata!", "err");
      setSelectedPath([]);
      setCurrentWord("");
      return;
    }

    // Check if valid word
    if (!isValidWord(wordLower, lang)) {
      showFeedback("Non nel dizionario", "err");
      setSelectedPath([]);
      setCurrentWord("");
      return;
    }

    // Check if path is valid on grid
    let pathValid = true;
    for (let i = 1; i < selectedPath.length; i++) {
      const [r1, c1] = selectedPath[i - 1];
      const [r2, c2] = selectedPath[i];
      if (!isAdjacent(r1, c1, r2, c2)) {
        pathValid = false;
        break;
      }
    }
    // Check no repeated cells
    const pathSet = new Set(selectedPath.map(([r, c]) => `${r},${c}`));
    if (pathSet.size !== selectedPath.length) pathValid = false;

    if (!pathValid) {
      showFeedback("Percorso non valido", "err");
      setSelectedPath([]);
      setCurrentWord("");
      return;
    }

    const pts = calculateWordScore(wordLower, lang);
    const newWord: FoundWord = {
      word: wordUpper,
      points: pts,
      path: selectedPath,
    };

    setFoundWords((prev) => [...prev, newWord]);
    setScore((prev) => prev + pts);
    showFeedback(`+${pts} punti!`, "ok");
    setSelectedPath([]);
    setCurrentWord("");
  }, [currentWord, selectedPath, foundWords, lang]);

  // ── Pointer/touch handling for swipe ──
  const getCellFromPoint = (x: number, y: number): [number, number] | null => {
    for (const [key, el] of cellRefs.current.entries()) {
      const rect = el.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        const [r, c] = key.split(",").map(Number);
        return [r, c];
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (phase !== "playing") return;
    e.preventDefault();
    const cell = getCellFromPoint(e.clientX, e.clientY);
    if (cell) {
      setIsDragging(true);
      setSelectedPath([cell]);
      setCurrentWord(grid[cell[0]][cell[1]].letter);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || phase !== "playing") return;
    e.preventDefault();
    const cell = getCellFromPoint(e.clientX, e.clientY);
    if (!cell) return;

    const [nr, nc] = cell;
    const lastCell = selectedPath[selectedPath.length - 1];
    if (!lastCell) return;
    const [lr, lc] = lastCell;

    // Check if going back (undo last)
    if (selectedPath.length >= 2) {
      const prev = selectedPath[selectedPath.length - 2];
      if (prev[0] === nr && prev[1] === nc) {
        setSelectedPath((p) => p.slice(0, -1));
        setCurrentWord((w) => w.slice(0, -1));
        return;
      }
    }

    // Same cell
    if (lr === nr && lc === nc) return;

    // Already in path
    if (selectedPath.some(([r, c]) => r === nr && c === nc)) return;

    // Must be adjacent
    if (!isAdjacent(lr, lc, nr, nc)) return;

    setSelectedPath((p) => [...p, cell]);
    setCurrentWord((w) => w + grid[nr][nc].letter);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (selectedPath.length >= 3) {
      submitWord();
    } else {
      setSelectedPath([]);
      setCurrentWord("");
    }
  };

  // ── Format time ──
  const formatTime = (seconds: number): string => {
    if (seconds < 0) return "∞";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // ── Check if cell is in selected path ──
  const isCellSelected = (r: number, c: number): boolean =>
    selectedPath.some(([sr, sc]) => sr === r && sc === c);

  const getCellIndex = (r: number, c: number): number =>
    selectedPath.findIndex(([sr, sc]) => sr === r && sc === c);

  // ── Render: MENU ──
  if (showRecords) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-amber-950/90 to-slate-900 text-white p-4 flex flex-col items-center">
        <div className="w-full max-w-lg">
          <button
            onClick={() => setShowRecords(false)}
            className="mb-4 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors"
          >
            ← Indietro
          </button>
          <h2 className="text-2xl font-bold mb-6 text-center">🏆 Record & Sessioni</h2>

          {/* Best scores */}
          <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 mb-4">
            <h3 className="font-semibold text-amber-400 mb-3">Migliori Punteggi</h3>
            {Object.keys(records.bestScore).length === 0 ? (
              <p className="text-white/50 text-sm">Nessun record ancora. Gioca!</p>
            ) : (
              <div className="space-y-2">
                {Object.entries(records.bestScore).map(([key, val]) => {
                  const [l, g, t] = key.split("_");
                  return (
                    <div key={key} className="flex justify-between items-center text-sm">
                      <span className="text-white/70">
                        {l.toUpperCase()} {g}×{g} | {t === "inf" ? "∞" : t + " min"}
                      </span>
                      <span className="font-bold text-amber-300">{val} pts</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Longest words */}
          <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 mb-4">
            <h3 className="font-semibold text-emerald-400 mb-3">Parole più Lunghe</h3>
            {Object.keys(records.longestWord).length === 0 ? (
              <p className="text-white/50 text-sm">Nessun record ancora.</p>
            ) : (
              <div className="space-y-2">
                {Object.entries(records.longestWord).map(([key, val]) => {
                  const [l, g, t] = key.split("_");
                  return (
                    <div key={key} className="flex justify-between items-center text-sm">
                      <span className="text-white/70">
                        {l.toUpperCase()} {g}×{g} | {t === "inf" ? "∞" : t + " min"}
                      </span>
                      <span className="font-bold text-emerald-300">{val} ({val.length} lett.)</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent sessions */}
          <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4">
            <h3 className="font-semibold text-sky-400 mb-3">Ultime Sessioni</h3>
            {records.sessions.length === 0 ? (
              <p className="text-white/50 text-sm">Nessuna sessione.</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {records.sessions.slice(0, 20).map((s) => (
                  <div key={s.id} className="bg-white/5 rounded-lg p-3 text-sm">
                    <div className="flex justify-between mb-1">
                      <span className="text-white/50">{s.date}</span>
                      <span className="font-bold text-sky-300">{s.score} pts</span>
                    </div>
                    <div className="text-white/60 text-xs">
                      {s.lang.toUpperCase()} {s.gridSize}×{s.gridSize} |{" "}
                      {s.timeOption ? s.timeOption + " min" : "∞"} | {s.wordsFound} parole
                      {s.longestWord && ` | Best: ${s.longestWord}`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Clear records */}
          <button
            onClick={() => {
              if (confirm("Cancellare tutti i record?")) {
                const empty = { bestScore: {}, longestWord: {}, sessions: [] };
                setRecords(empty);
                saveRecords(empty);
              }
            }}
            className="mt-4 w-full px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg text-sm transition-colors"
          >
            Cancella tutti i record
          </button>
        </div>
      </div>
    );
  }

  if (phase === "menu") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-amber-950/90 to-slate-900 text-white flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Title */}
          <div className="text-center mb-8">
            <h1 className="text-5xl font-black tracking-tight mb-2">
              <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-red-400 bg-clip-text text-transparent">
                WORD
              </span>
              <span className="bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
                HUNT
              </span>
            </h1>
            <p className="text-white/50 text-sm">Trova più parole che puoi!</p>
          </div>

          {/* Language */}
          <div className="mb-5">
            <label className="block text-xs text-white/40 mb-2 uppercase tracking-wider">Lingua</label>
            <div className="flex gap-2">
              {(["it", "en"] as Lang[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all ${
                    lang === l
                      ? "bg-gradient-to-r from-amber-400 to-yellow-500 shadow-lg shadow-amber-500/30"
                      : "bg-white/5 hover:bg-white/10"
                  }`}
                >
                  {l === "it" ? "🇮🇹 Italiano" : "🇬🇧 English"}
                </button>
              ))}
            </div>
          </div>

          {/* Grid size */}
          <div className="mb-5">
            <label className="block text-xs text-white/40 mb-2 uppercase tracking-wider">Griglia</label>
            <div className="flex gap-2">
              {GRID_SIZES.map((g) => (
                <button
                  key={g.value}
                  onClick={() => setGridSize(g.value)}
                  className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all ${
                    gridSize === g.value
                      ? "bg-gradient-to-r from-amber-400 to-yellow-500 shadow-lg shadow-amber-500/30"
                      : "bg-white/5 hover:bg-white/10"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time */}
          <div className="mb-8">
            <label className="block text-xs text-white/40 mb-2 uppercase tracking-wider">Tempo</label>
            <div className="grid grid-cols-4 gap-2">
              {TIME_OPTIONS.map((t) => (
                <button
                  key={t.label}
                  onClick={() => setTimeOption(t.value)}
                  className={`py-2.5 rounded-lg text-center transition-all ${
                    timeOption === t.value
                      ? "bg-gradient-to-r from-amber-400 to-yellow-500 shadow-lg shadow-amber-500/30"
                      : "bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <div className="font-bold text-sm">{t.label}</div>
                  <div className="text-[10px] text-white/50">{t.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Start */}
          <button
            onClick={startGame}
            className="w-full py-4 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 rounded-xl font-black text-lg tracking-wide shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 transition-all hover:scale-[1.02] active:scale-95"
          >
            GIOCA!
          </button>

          {/* Records button */}
          <button
            onClick={() => setShowRecords(true)}
            className="w-full mt-3 py-3 bg-white/5 hover:bg-white/10 rounded-xl font-semibold text-sm transition-colors"
          >
            🏆 Record & Sessioni
          </button>
        </div>
      </div>
    );
  }

  // ── Render: RESULTS ──
  if (phase === "results") {
    const key = getRecordKey(lang, gridSize, timeOption);
    const isNewBest = records.bestScore[key] === score;
    const unfoundWords = Array.from(allValidWords.entries())
      .filter(([w]) => !foundWords.some((fw) => fw.word.toUpperCase() === w))
      .sort((a, b) => b[0].length - a[0].length)
      .slice(0, 30);

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-amber-950/90 to-slate-900 text-white flex flex-col items-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            {isNewBest && (
              <div className="text-amber-400 font-bold text-sm mb-2 animate-pulse">
                🏆 NUOVO RECORD!
              </div>
            )}
            <h2 className="text-3xl font-black mb-1">Partita Finita!</h2>
            <p className="text-white/50 text-sm">
              {lang.toUpperCase()} | {gridSize}×{gridSize} |{" "}
              {timeOption ? timeOption + " min" : "∞"}
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-white/5 rounded-xl p-3 text-center">
              <div className="text-2xl font-black text-amber-400">{score}</div>
              <div className="text-xs text-white/50">Punti</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3 text-center">
              <div className="text-2xl font-black text-emerald-400">{foundWords.length}</div>
              <div className="text-xs text-white/50">Parole</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3 text-center">
              <div className="text-2xl font-black text-sky-400">
                {foundWords.reduce((best, fw) => Math.max(best, fw.word.length), 0)}
              </div>
              <div className="text-xs text-white/50">Max Lett.</div>
            </div>
          </div>

          {/* Found words */}
          <div className="bg-white/5 rounded-xl p-4 mb-4">
            <h3 className="font-semibold text-emerald-400 mb-2 text-sm">
              Parole trovate ({foundWords.length})
            </h3>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {foundWords
                .sort((a, b) => b.points - a.points)
                .map((fw, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 bg-emerald-500/20 text-emerald-300 rounded text-xs font-medium"
                  >
                    {fw.word} <span className="text-emerald-400/60">+{fw.points}</span>
                  </span>
                ))}
            </div>
          </div>

          {/* Words you missed */}
          {unfoundWords.length > 0 && (
            <div className="bg-white/5 rounded-xl p-4 mb-6">
              <h3 className="font-semibold text-red-400 mb-2 text-sm">
                Parole mancate (prime {Math.min(unfoundWords.length, 30)})
              </h3>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                {unfoundWords.map(([w], i) => (
                  <span
                    key={i}
                    className="px-2 py-1 bg-red-500/15 text-red-300/70 rounded text-xs"
                  >
                    {w}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={startGame}
              className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-orange-500 rounded-xl font-bold shadow-lg hover:scale-[1.02] active:scale-95 transition-all"
            >
              Rigioca
            </button>
            <button
              onClick={() => setPhase("menu")}
              className="flex-1 py-3 bg-white/10 hover:bg-white/15 rounded-xl font-semibold transition-colors"
            >
              Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Render: PLAYING ──
  const timerPercent = timeOption !== null ? (timeLeft / (timeOption * 60)) * 100 : 100;
  const timerColor =
    timerPercent > 50
      ? "from-emerald-400 to-green-400"
      : timerPercent > 20
      ? "from-amber-400 to-yellow-400"
      : "from-red-500 to-rose-500";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-amber-950/90 to-slate-900 text-white flex flex-col items-center select-none">
      {/* Header bar */}
      <div className="w-full max-w-lg px-4 pt-3 pb-2">
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={() => {
              if (confirm("Vuoi davvero uscire? La partita verrà persa.")) {
                endGame();
              }
            }}
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs transition-colors"
          >
            ✕ Esci
          </button>
          <div className="text-center">
            <span className="text-xs text-white/40">
              {lang.toUpperCase()} {gridSize}×{gridSize}
            </span>
          </div>
          <div className="text-right">
            <div className="text-xl font-black text-amber-400">{score}</div>
          </div>
        </div>

        {/* Timer bar */}
        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden mb-1">
          <div
            className={`h-full bg-gradient-to-r ${timerColor} rounded-full transition-all duration-1000 ease-linear`}
            style={{ width: `${timerPercent}%` }}
          />
        </div>
        <div className="text-center text-sm font-mono text-white/60">
          {formatTime(timeLeft)}
        </div>
      </div>

      {/* Current word display */}
      <div className="h-12 flex items-center justify-center mb-2">
        {currentWord ? (
          <div
            className={`px-6 py-2 rounded-xl font-black text-xl tracking-wider ${
              feedback.type === "ok"
                ? "bg-emerald-500/30 text-emerald-300"
                : feedback.type === "err"
                ? "bg-red-500/30 text-red-300"
                : "bg-white/10 text-white"
            } transition-colors`}
          >
            {currentWord}
          </div>
        ) : feedback.msg ? (
          <div
            className={`px-4 py-2 rounded-xl font-semibold text-sm ${
              feedback.type === "ok" ? "text-emerald-400" : "text-red-400"
            }`}
          >
            {feedback.msg}
          </div>
        ) : (
          <div className="text-white/20 text-sm">Trascina sulle lettere</div>
        )}
      </div>

      {/* Grid */}
      <div
        ref={gridRef}
        className="relative touch-none"
        style={{
          width: gridSize * (cellSize + gap) - gap,
          height: gridSize * (cellSize + gap) - gap,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* SVG path lines */}
        <svg
          className="absolute inset-0 pointer-events-none"
          width={gridSize * (cellSize + gap) - gap}
          height={gridSize * (cellSize + gap) - gap}
          style={{ zIndex: 0 }}
        >
          {selectedPath.length > 1 &&
            selectedPath.slice(1).map((_, i) => {
              const [r1, c1] = selectedPath[i];
              const [r2, c2] = selectedPath[i + 1];
              const x1 = c1 * (cellSize + gap) + cellSize / 2;
              const y1 = r1 * (cellSize + gap) + cellSize / 2;
              const x2 = c2 * (cellSize + gap) + cellSize / 2;
              const y2 = r2 * (cellSize + gap) + cellSize / 2;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="rgba(168,85,247,0.6)"
                  strokeWidth={4}
                  strokeLinecap="round"
                />
              );
            })}
        </svg>

        {/* Cells */}
        {grid.map((row, ri) =>
          row.map((cell, ci) => {
            const selected = isCellSelected(ri, ci);
            const idx = getCellIndex(ri, ci);
            const isFirst = idx === 0;
            const isLast = idx === selectedPath.length - 1 && selectedPath.length > 0;

            return (
              <div
                key={`${ri}-${ci}`}
                ref={(el) => {
                  if (el) cellRefs.current.set(`${ri},${ci}`, el);
                }}
                className={`absolute flex flex-col items-center justify-center rounded-xl font-black transition-all duration-100 ${
                  selected
                    ? isFirst
                      ? "bg-gradient-to-br from-amber-400 to-yellow-500 scale-110 shadow-lg shadow-amber-500/40"
                      : isLast
                      ? "bg-gradient-to-br from-amber-500 to-orange-500 scale-110 shadow-lg shadow-amber-500/40"
                      : "bg-gradient-to-br from-amber-600/80 to-yellow-600/80 scale-105"
                    : "bg-white/10 hover:bg-white/15"
                }`}
                style={{
                  width: cellSize,
                  height: cellSize,
                  left: ci * (cellSize + gap),
                  top: ri * (cellSize + gap),
                  zIndex: selected ? 10 : 1,
                  fontSize: cellSize * 0.4,
                }}
              >
                <span>{cell.letter}</span>
                <span
                  className="text-white/30 font-normal"
                  style={{ fontSize: cellSize * 0.15 }}
                >
                  {cell.points}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Found words list */}
      <div className="w-full max-w-lg px-4 mt-4 flex-1 overflow-hidden">
        <div className="text-xs text-white/40 mb-2">
          Trovate: {foundWords.length}{" "}
          {allValidWords.size > 0 && (
            <span className="text-white/20">/ {allValidWords.size} possibili</span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pb-4">
          {foundWords
            .slice()
            .reverse()
            .map((fw, i) => (
              <span
                key={i}
                className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded text-xs font-medium"
              >
                {fw.word}{" "}
                <span className="text-emerald-400/50 text-[10px]">+{fw.points}</span>
              </span>
            ))}
        </div>
      </div>
    </div>
  );
};

export default WordHunt;
