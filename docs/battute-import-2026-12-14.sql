-- Importazione dati, non migrazione dello schema.
-- File: 1. A proposito ho saputo che ti ha (pasted).md, caricato da Algeri Luca il 14 dicembre 2026.
-- 100 battute grezze, 72 ammesse dopo il filtro editoriale (volgarità, sesso, droga, insulti, religione, testi troncati).
WITH candidates(text, source_hash) AS (
  VALUES
    ('A proposito ho saputo che ti ha chiamato e ti ha chiesto scusa per lo scherzo che ti ha fatto, come chi?...la natura!', 'b3d88bdd60a1a857a731653e678dd44713df0e98cdbda9a1dcb0a9afdf565c81'),
    ('- "Attenzione, astronave chiama base, un uomo ci sta fotografando..che cosa dobbiamo fare?" - "Base ad astronave..sorridete!!"', 'f0c1fe4d5edef9538365f574cd851f9e14b46046c2f94a300da808f905a6da0c'),
    ('Sei tanto basso che per sputare a terra devi prendere la scala!', 'eada3a2185efd515f5e99e74130fd07b227502aa3298d2df8b135e7d50ae854f'),
    ('La luna ad una stella: "mamma mia stasera ho mangiato troppo, mi sento da scoppiare" e la stella: "ma dai prenditi un diger selz così digerisci" Cosa è? Una luna piena!', 'ee81b29e1d7bb323dd69c67bbc2c46453121236e14665c2f895fbda810dc4dca'),
    ('Sapete qual''è la barzelletta più antipatica? .... non ve la dico, non ve la dico!', 'd7790c851f878d0af2d83d2680bf2b3febbcf7fc058bc53b4d5d2b0598c7a7f0'),
    ('- "Scusa a che ti serve un trampolino in bagno?" - "Ah, niente... lo utilizzo quando faccio un salto al bagno"', '548a45a1d2be7841e702c11fc6825ebaa122a2ba059986a5c4ba15ad1bcdc74b'),
    ('- "Mariolino la sai la differenza fra una pizza calda ed una fetta di mortadella fredda?" - "no non la so" - "allora non ne vale la pena offrirti la pizza...se non conosci la differenza facevo meglio offrirti una fetta di mortadella"', '02ea4709bea9e6e55fa81548b2ef1fd62b6e865557c253c74eed399ec8d9ffc0'),
    ('L''amico di una persona, sapendo che è malato, lo va a trovare e gli chiede: - "ciao Marco, come stai?" - "molto molto male" - "sei sicuro?" - "no, sono simalato..."', 'f11de7e168c502441727bd5e644042d1900ad3dc976628dfc5e05218b8199864'),
    ('Principio attivo della termo dinamica: ci siamo messi d''accordo prima...e dopo mezz''ora precipiti a vedere la Moviola....', '145720196cbf834b9ff69f31c81a979db3f741b7e1ebfec98342c93f75fb6746'),
    ('Ma se Pitagora va in barca...Teo rema?', '17a5b05701066ef652e60acf819dced1b920cff2f71c5aa5ff5a221adde5a5b3'),
    ('Ma se sono mongola e ne vado fiera..divento una mongolfiera?!', 'f83f04ec2bdbf173bff0ddfb87f708bebcb0e54656fa6ce9f136acc01c45c45d'),
    ('Due amici arrivano in un ristorante all''ora della chiusura e vedono dalla vetrina chiusa tutte le sedie capovolte e messe sopra i tavoli. Allora uno dei due dice all''altro: "è una fortuna che abbiamo trovato chiuso, altrimenti qui ci avrebbero fatto mangiare capovolti sotto le sedie, ma mica sono stupido io"', 'e2db317c7fe6f059f620226b32107fca5dca565b1be6a6888a20e939e79ec82b'),
    ('Lungo una strada di montagna un automobilista apre il finestrino e fa cenno ad un altro: "guardi che ha il paraurti ammaccato!!" l''altro ferma la macchina, scende e scoppia in un pianto disperato e lui: "suvvia, non faccia così....in fondo si tratta solo di un paraurti!" e il signore piangendo: "lo so, ma dov''è andata la roulotte??"', 'd8a40396160456f6955ce175af405fd0fafa74a3994cc1f981cfe69bb9ebd2b9'),
    ('Un altoparlante dello stadio: "attenzione!! è stata ritrovata una mazzetta di soldi contenente 150 banconote da 500 euro legata con un elastico....chiunque l''avesse persa può recarsi in cabina fonica per ritirare l''elastico!!"', '1488b8166966d305311fae40f2536fc9710ed02aa322fcfb3b385b072e83b091'),
    ('Sapete perchè ogni persona si deve ricordare chi è?...perchè....che figura faranno all''appello??', 'be431721df968c5d9bdb901957b82060f793a42bc8dd970a3813ad52f380edf1'),
    ('Quando moriremo?...quando lo uccise romolo!!!', 'a7338c2e901f91c836c0f6ed5762bcf3af0bd4d14e334dcf6a608e508d663309'),
    ('Una giovane ed inesperta ballerina si esibisce davanti all''insegnante nel balletto "la morte del cigno" poi ansiosa chiede com''è andata e l''insegnante, scuotendo la testa: "povera bestia..."', '266fbbd297034005955f9cd0ccdeb2f53ac5436202b442befedfa769317e6ad6'),
    ('Fra fucili: - "Hey ti va di fare una battuta di caccia?" - "Certo...allora..un cacciatore dice ad un coniglio: "non ti abbattere ci penso io""', '5c17f12497385ed136c8e98f51c47f173eeddeae7826d92aa25b4614db363157'),
    ('Volete sentire una freddura? Iceberg...', '23fc20576ec5b8241a0479da03554aed6ca1d49751fef9054274068b0727b4c5'),
    ('Il ministro di spedizione americano è "frank bull" e sua moglie è "cart line".', '4e5511462d5ee39dcfcad35e909c60040f33a449acc7f3b6dfacad80e92e0c1b'),
    ('Ho la maglia di Boateng. Cosa ci faccio? Bo a teng!', 'bec11d6f5435afa61aab809add557b44746d8216704fdeedc0516547c280dce9'),
    ('Cosa ci fanno due Budda fuori da una discoteca? I buddafuori', '516cbf535d5f5d89114e294217abfc30e206b885af67bf44b60d83d7b10cac65'),
    ('Il mio problema più grosso è che ho una grande fede. Non tanto per la fede grande, ma per il fatto che ho il dito sottile a la perdo di continuo, ma poi la ritrovo sempre per fortuna.', '5f230e633dc0175bc9a1ccef392402a1f4c2afbab7a443106baec06f762fce65'),
    ('Sapete perché i vampiri non ci vedono quasi per niente? Perché, il più delle volte, quando escono loro noi siamo già a dormire.', '56f22967d5f2a8547ac8fbbd047c093331f7a1592985f854e0a2852820fb29fb'),
    ('Mia madre non ama gli animali, forse perché non li riesce a domare. A noi ci ha domati tutti col frustino e le occhiate cattive, poi però è diventata vecchia e col frustino ora ci si può pulire i denti. La vista è calata e le occhiate le può dare alla dentiera per vedere dove l''ha messa.', 'a8ed3c2450812188aee629524767e5a04ca9295a012b2dd260fc838530cccae7'),
    ('Mio padre anni fa si comprò un cavallo da corsa, non è che lo cavalcava lui, ma questo non vinceva mai. Alla fine se ne è dovuto disfare perché l''unico a dover correre veramente era lui a fine gara quando arrivavano gli scommettitori incavolati.', 'ba34d4345ec2ffb0c1c25f1d504c7cde2b0f228f937dd8a77e6ea5c1d88316ee'),
    ('Io ho un fratello, ma non lo vedo da un sacco di anni, sarà perché è rimasto chiuso nel bagno alla festa di halloween dello strangolatore di Londra e nessuno ha osato aprire quella porta, ma sta di fatto che da allora sua moglie ha smesso di andare al bagno, fa tutto dietro l''aiuola di casa.', '2ff5cbb27418ef93fbac0888471d8e39777e4bef340a12593a0eec4f0ca9830f'),
    ('L''unico superstite giapponese: eroita a kaka!', '69d821a787d82bac4528fad729cb5f225eb2a6564fbf797b55c5ab5287975507'),
    ('Il più famoso vulcanologo giapponese: Sari fuma me do!', 'db67ae28e48d837819f984b251b96120eec5ad0704f14a5a9234f6e74a0ce214'),
    ('Giuseppe e Maria offrono 10.000 euro per la scomparsa dell''asino...ora 2 sono le cose: o mi offrì di più o gli dico dove sei!', 'f0692143ac4226ba6af7af64918b71e86dd36daeca8f1f48832ca4c6f28c7c44'),
    ('Cosa ci fa il sangue su una bara? o'' sang'' e chi te'' muort''', 'ad79653d870466cb861558e2ecc48661e4ab720f96f387d415e3a480050c3787'),
    ('Hai il pollice verde riguardo alla natura? Allora lavatelo!', 'f133f07e5b54210a344979e6328bc0fed938084966665fff240938d0746616c4'),
    ('Fiore maschio: "ti amo" Fiore femmina: "anch''io" Fiore maschio: "chiamiamo l''ape?"', '14154f08a543693f283e07de6853df903b7f37c5182d8abcd5712ed6a3fb7463'),
    ('La scuola è come una sfera piu la giri piu ti accorgi che è una palla....', '935e4c3064703eaf40c11e97f3ce042edb40bf310ff3d8a0f38715c3d8f2bc23'),
    ('Il presentatore vicino al giocatore: "visto che sei in un momento di difficoltà lo vuoi un consiglio?..fai come vuoi".', 'b9c2fc48ebd39c727cf4cfc47b07cf56dfbecc720c68c703334dc0c448408d0d'),
    ('Una donna sale sul taxi e dice al taxista: "mi raccomando stia attento ho otto figli" e il taxista risponde: "..e dice a me di stare attento?"', '042c0aeac0f38f23e654ea18bdea8c04636d37078a07f5bdac95c6d73d87d417'),
    ('Se la scuola fosse una corda la salterei tutte le mattine ! !', '4d789be126e5904cfb2a1a4ebb9bbaa3caec326e3c238aa7bf2f5d9d6c7ed95c'),
    ('Io perdo, tu perdi, egli perde, noi perdiamo, voi perdete, essi perdono...che tempo è? tempo perso', '21aed2dc52a78d4c044bf5f07daec72c6a24ce3d037534c1d96cdabfa1fd7aa6'),
    ('Tra gelati: "t''ama rindo?.. no ama rena ma pare che menta..."', '0e0d02a605b63d5a95b7b78a12b5b10ccc136e09672f7509d6de04d208513274'),
    ('Un interista parla con un amico e gli dice: "che squadra tifi?" e l''amico gli dice: "indovina!! tifo una squadra che sta più alta in classifica dell''inter" allora l''interista dice: "se la metti così, ora che indovino... faccio prima a vincere al lotto!"', '034ec4b03e1329c45cbb697d4b0acd5fd089616099e283b9bda9a0a0d8a00c15'),
    ('Non è vero che la juve ruba tutte le partite....le paga tutte, fino all''ultimo centesimo!!!', 'ed1e5d780604d52e91e1b25713db89493ab937fbde70ba77400168762f02190d'),
    ('Un vecchietto non aveva i denti e andò a comprare il dentifricio mentadent ma lui leggeva il titolo del dentifricio come "senzadent"!', 'b00d2cff36bcb9c4c8d0fecf9c978185170d4db0963d297e30607164be6925da'),
    ('Un pò di lavoro non ha mai ucciso nessuno ma perchè rischiare?', '464984b985c96cac802ab51d330725cbc6da8e47107b06446ca14b5dabec6e4d'),
    ('L''alcol è il peggior nemico dell''uomo....mai fuggire davanti al nemico!', 'a307233aee2af0381f1f8ab8a5b12efcc35f3d9c80b098d4223350e51323802e'),
    ('Un uomo ubriaco se ne vuole tornare a casa e non sa come fare e dice: "visto che qui il mondo gira...casa mia, prima o poi, passa da qua".', '14f24f1e733079f1b33b4c5509e9adcb71755d4e47b94fd140289092f25771b3'),
    ('Se la professoressa di storia ti dice: "Cosa occupò per prima Alessandro Magno?" e voi: "la cucina..."', '8f3e04d7388f5ddc85afd99e6d461b09f164bf703979ab3e39555f4008a8a4d2'),
    ('Ma due monologhi formano un biologo?', '20c7776595a178886eb8344cdb9c173f8dbd21a974ccc60b3b42fb32da8f3848'),
    ('Ma le favelas si trovano nelle campagnas?', '764b88195b48d9016ecf63958fe60eeffc9d4f5a8a9ac12f86faf321b585f3f9'),
    ('- "Lavoro con la L?" - "...Lavoratore!...Larcheologo!...Ladro!" - "Grazie, Lei è un genio!"', '4ece2c30607b153eb83fc3d8307222efdddbdb55d0845c7b736530bedb05c3bf'),
    ('E nella vita non c''è solo il calcio...c''è anche il magnesio, il fosforo...', 'a1745d24ee3847bb5926031c0c3c0f1cff1dc139bd616889a02ea38c3eadfd29'),
    ('Interrogazione di storia: - "lisa quale era il colmo di Attila, re degli unni?" - "unno per tutti, tutti per unno!"', '16825967e0108543df99c6e80e4d9f83644d953faf61a23a2a0b0ce056380292'),
    ('Chi porta il carbonchio? la befanchia!', '3bec45fef8635a20dd0f9824c309148a30e1558bb36e6ee0f88362e1810416fc'),
    ('Al primo incontro d''amore: - "lei ....io mi chiamo maria" - "lui.....io..no".', '58c58701ce4fba7045d7b17712bcc93230bb8143943d4869a6ae22bf0154ca95'),
    ('PROFESSORI: Pazzi Ricattatori Oppure Fessi E Spudrati Sanno Ossessionare Ragazzi Innocenti', '53b32e941d6b0cec222cd12ff641abeb78fa61ff346276d3a0dcf551e1844a88'),
    ('Lo confesso, ci sono stata a letto, era bello era carino...era il mio pigiamino!', '40c8422d6a08586bbd1b98d04a808add84387733ba81b6d83c7dab31c6c9d706'),
    ('La prof di francese mi ha detto che chiedo sempre di andare al bagno perchè il francese è diuretico quindi consiglio a tutti di usare il francese al posto di una tisana diuretica e io ho detto a un mio amico: "fra nce se..crede"', '715684adaf6047c61f005dcb624d2fc8d379849bf4049283551b59b61241b799'),
    ('Se la scuola fosse la luce della mia vita preferirei stare al buio!!!!', '96c575ea0304e66687ae5847b62019aa3021f7ccaf640032d00c461f3979e587'),
    ('- "Scusi signore sa dirmi l''ora?" - "si...ora?"', 'e64002da7584a52094e8ad4879a9d2cec08f2c898798c5d5aaaae1f9376e989f'),
    ('Vi racconto una battuta molto profonda...un pozzo!', 'b4b64543bed0e1ba2b597893cac7bc9781ffba6fe4c67f5cb803fec0b9aa602c'),
    ('FIAT: federazione italiana arbitri torinesi', '0902b52aff68cdb47ddfb638ca2e762d83e635ca9dab5bac2a228d0583f3a618'),
    ('Nel mezzo del cammin di nostra vita...mi accorsi che la voglia di studiare era finita!!', '3093d7ee9221008597096400262d3a1f0ee2c527a49f2a92efb6e5bf5bf6e726'),
    ('Non è vero che i cani sono senza mutande...ci sono i... Boxer!!!', 'e3db97ff2d493f94d8ad5c9f27efa0bf63b588147e992bb9f320360005278839'),
    ('La barzelletta più corta del mondo: inter!!', '8e1e8bd8779cbf81d69194db0af8c5db90e33301e3b7c2c2c04f95e0c2234a77'),
    ('Un pazzo fa buttare della gente da un grattacielo: - "vado a prendermi un caffè, dice lui al suo collega" Dopo 5 minuti torna e vede che uno lo fa buttare a farfalla, l''altro a x, l'' altro a colonna: - "che cavolo fai?" - "stavo solo giocando a tetris".', 'e119a0d07f8a9395b6757a2589ba9bd98fd6b49babb65511a89643cfc11a74cb'),
    ('Wonder woman sei spacciata! Lo so, sono un''eroina!!', 'a8db67d83de19ce74a0b4ebed26a3d23e2ef15f9c666f77305ee189c0823ab0a'),
    ('Due arance attraversano la strada e una viene schiacciata e l''altra dice: "muoviti spremuta"', '3e80b7df3cd4ab85404d914709d56b61237de40fea8ac7aac334a17be784c2a8'),
    ('"scusa tu fumi!!" "no, solo quando brucio!!!"', 'f3961ddb65a5db1814a426a29ad20b5240b9b785c51ae8908e4b49f2fb97b546'),
    ('Dalla non è un cantante... è un consiglio!!!', 'ef0eb639aa2565eb7d192b35655abd295ff105a19ed829bad420f9be23f222f1'),
    ('Nella strada che passa vicino alla scuola, c''è un cartello: automobilisti rallentate, potreste investire gli scolari. Una mano ignota ha aggiunto questo graffito: se proprio non volete rallentare mirate i professori!', '1d72bd624af3079ce377a221dc75e6e0f21e5f53a161048555f2ac74ac9d35cb'),
    ('Non discutere mai con un professore idiota, può portarti al suo livello e batterti con l''esperienza..!', 'c9de5b42658c90e9f6aedb05733d64e8128a2cfc960bbb4f2c36824b703b6aa6'),
    ('La scuola è come il cesso..ogni tanto bisogna andarci no?', 'a80f199a6cd48fdaf83720dde967e967ce256c98ba0df94abbc063bfd2af2016'),
    ('Prima di offendere qualcuno contate fino a 10...vi verranno in mente molti più insulti!', 'd382a284e6422c174e7c51a8d2f1e92ea87f8ee033bed5088119ee0cdb166b41')
)
INSERT INTO public.telfy_jokes
  (text, kind, language, source, source_hash, active, origin, source_url, permission_note)
SELECT c.text, 'freddura', 'it', 'Raccolta di Algeri Luca', c.source_hash, true,
  'authorized', NULL,
  'File caricato da Algeri Luca il 14 dicembre 2026 e richiesto per Battute; importazione del file fornito.'
FROM candidates c
WHERE NOT EXISTS (
  SELECT 1 FROM public.telfy_jokes j
  WHERE j.source_hash = c.source_hash
    OR regexp_replace(lower(j.text), '[^[:alnum:]]', '', 'g')
       = regexp_replace(lower(c.text), '[^[:alnum:]]', '', 'g')
)
ON CONFLICT (source_hash) DO NOTHING
RETURNING id;
