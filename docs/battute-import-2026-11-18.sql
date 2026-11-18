-- Importazione dati, non migrazione dello schema.
-- File: Battute_estratte_pasted-3.md, caricato da Algeri Luca il 18 novembre 2026.
-- 100 battute grezze, 71 ammesse dopo il filtro editoriale (via insulti,
-- contenuti sessuali, battute su disabilità o religione e testi senza senso).
-- Inserimento idempotente: niente doppioni per hash o per testo normalizzato.
WITH candidates(text, source_hash) AS (
  VALUES
    ('In edicola: «Avete Famiglia Cristiana?» «No, purtroppo io e mio marito ci siamo separati.»', '48f76175a764ec148c2e7d82fa00b6f7cb52af4ad87f723cd0a8b66f2e3a5b9f'),
    ('Ho chiesto a un cervo qual era il film che l''aveva colpito di più: Il cacciatore!', '9ddbe9b2dff6b929dea567414b25e2ad99e419f30cf8568d49a6b89cd248a84c'),
    ('Perché fai fatica a parlare con i mobili? Perché il tavolo è riservato.', 'bcbf1ab5a5f5fcfd9b0d6d5c35ac22f1d69b2951c2e354d637a5f98fe797622a'),
    ('Perché il brodo di Hollywood è il più buono? È pieno di star!', '479640d0269bd1d5a36602beba2980de31423eb2b0d64e3e73366b33a83d05bf'),
    ('Nella radio c''è tanto zucchero? La radio avrà il diabete.', 'd7cd961dc19a335ee53a845bf53db88f7eda508d057c9b1388fb6e4e85641f44'),
    ('Come hai vinto il gran premio di matematica? Ero sempre al punto di partenza con la Formula Uno.', '926af7ee9f59589f48d2e4bd86852c63e130872fc2c05f839f617cfdabe3fd3c'),
    ('Qual è il gioco più temuto da Carlo Conti? La Corrida!', 'e9ed16d3be0183489bd7ddd8b5ab53bbc06eec07d6a79fa28ee38ee539765760'),
    ('I frutti hanno fatto qualcosa che non va bene? Fragola ha cantato!', '397a4cfc4e9adcff40365cc7a1361c149869a6e47052abbc7d6e046dc709fff8'),
    ('Nella musica vali zero? Allora sei bravo!', '1c44d00ddd4c04eda31a8a14fe591182a0e90b469539eab81500abb5ff2463a6'),
    ('Il pesce che è passato alla storia? Lo storione.', '6d7a94d31750276db9c325175049529d2f6fcd5b5fb194dc8323fc78031b2189'),
    ('L''inverno è diventato ricco facendo il cameriere: faceva pagare il coperto!', '0c862c911fa55eeb938dfa6be052168925cf6dd3a591b04e300afea08735eb9c'),
    ('Sei un tipo in gamba? Doppiamente in gamba.', 'c70ac4d924bdfbb233970faf99e37453881775dcb6fddb1d8810381444ab6b51'),
    ('Gli allevatori combinano sempre papere? Sarà contenta la volpe!', '310f9b9064eb982c8210ec53c1bf16f1e7567f79f4ca24ec2984f6ceefb74539'),
    ('Cappuccetto Rosso, perché non ti muovi più? In tutte le case c''è il cartello «Attenti al lupo»!', '7b557a62bc0ef00547a875e626a76c859b14c342486b33fe587cd165e097c7cf'),
    ('Cosa ha detto un meccanico? Ho cambiato tanti cuscinetti alla Bella Addormentata!', '84f2b7e6e25bb20b194f6237ff95f85101dbc54f32d904d485d32b438ffe1dab'),
    ('Perché ti piace tanto il nano? Non ha manie di grandezza!', '2953e40f8c37639d61f4bcc5d812be2f6a64a66c88cfd93eb812dfc65de7877c'),
    ('Il segreto per arrivare alla vecchiaia? Compiere tanti anni!', '1119793055ed8fc9c97adf148a24a6f8a9f803afd6d324ab9bd2fa623feab687'),
    ('Quando Mosè divide le acque diventa leggermente frizzante.', '686b424134789d39c85a176178c0eb3014d4f679f27adfbd94ffb1e9b63ccacb'),
    ('Gli alberi che hai fatto su scala? Salici!', '9e2ac9f6a93f3a283c1bbe723dd484e4a740cbadeabb64a3696a55137e2565c7'),
    ('Non scoraggiarti se non ricordi mai una canzone di Jovanotti: pensa positivo!', '3309b84a1eb09c9525410e1074d488c06a3fde67411345c753dd2f62861c9a7e'),
    ('Riserva indiana: Toro Seduto cerca vacca seduta!', '98ec22a375b3f49b1e1f68a7c4594d3c38fa001ac03e360ce790edf31d4d4677'),
    ('A che pittore pensi quando devi prendere qualcosa? Dalì!', 'd5bd7d55dbd04f00a9f82b1619000b6672527ed8e7fd74f3ff7311b082fdaf08'),
    ('Hai mai visto un film da Oscar? Non conosco nessuno che si chiami Oscar!', '84d2ea1c228fb3d4fbd810ca798005210de316385ec0aa590cd8d5614f34d08c'),
    ('«Si metta in fila!» «No, mi metto in Nike.»', '46af55fe030823576186bdc741e07b9e21ea9345468373bd960e8fc93bb167d1'),
    ('Babbo Natale, chi ti piace del calcio? Dona... Doni!', '034e792f75539278f39e98e6260b4c98c143caa3a213871ec278fa290c578289'),
    ('Meccanico, hai paura del motore a reazione? No, ho paura della donna a reazione.', '9107b367ffe62ed86a9ec9ec05763ce7b5493d0c2c89136d57986c48bc9bddea'),
    ('«Specchio delle mie brame, chi è la più bella del reame?» Non mi ha neanche risposto.', '15cff46f84b1bf6e33ad3a973a8d5a15b1aa15cb13e693d063d4ec5253ee4e0a'),
    ('Perché il Jack affonda nel poker? Il Jack è del Titanic!', 'f32e7e55af1cb3db6ffd2aa11955c54755e1a0a856c85296cc2fd1e9ed0adcc1'),
    ('«Pronto, parlo con la famiglia Incerti?» «No, la famiglia Sicuri.»', '1632311327882e256f63449f54a0db614454d70ce6a1ffe154cf1d3dc3051036'),
    ('Perché Oriana Fallaci non gioca più a calcio? Faceva sempre fallacci!', 'c83b46785038ffc959b1ec7fb2d0cbc06d1d81245e99ecca281f244721f68cd9'),
    ('Non fare il passo più lungo della gamba! Non ti preoccupare, ho le gambe chilometriche.', '084cdcc98a6e6a686bdba0cf44b061ba933540787495e2ec2a60fd0b89c3ac19'),
    ('Lo sai che la sottrazione ha molti anni? Ma ne dimostra di meno.', 'e652d6a9b483cde5b602ee3699aebe0011168c9a5ba9c2ab9b6bb6d3acb311f3'),
    ('«Come ti chiami?» «Dolores, e tu?» «Guaritos.»', 'f95283b735665ce312569850257ad3ceef04a6195fcf901b23a55911aa589a0b'),
    ('Un allevatore dice: «La faraona vuole comandare ai polli? Ma non siamo mica nell''antico Egitto!»', '806af59dee579228bfb7ad27c6d69f2a812659f59a856a05da6b06fff68caddb'),
    ('Quanto valgono per te gli abbracci? Più dei biscotti!', '033a8b93fc8aa07b8428f41d9e5001c215eb7c93349c9a49b05814804bfad4ac'),
    ('La televisione non funziona più? Non stare a guardare!', 'fb2ecd00bc8e65d5d34da479195c36242c36f7533028315e91920dcaa1e3612a'),
    ('«Come ti chiami?» «Donato, e tu?» «Ricevuto!»', '76979b8283ae84c7745bf5ccdbf7c135da28b6fe8a8bfed7adfb8a9de96c2efd'),
    ('Tu non capisci un cavolo? Però capisci tutte le altre verdure!', '0efe8a804b5e10465e2c495db4aba4e5d8560ae4ccc4389f4c483be9ad89fcc3'),
    ('«Perché ti lavi?» «Perché se mi fermano i carabinieri sono una persona pulita.»', '3a970b3ae310b6e7c7bdcc9503cc0f24044959889312d540f57560da28662446'),
    ('Geografia: «Dove si trova il Gran Sasso?» «Il gran sasso l''ho trovato in strada.»', 'c94b2e4baec0454e59fd8c6c3bf438e66a78269018448e9fad603c750694ccd1'),
    ('Come mai hai comprato 16 panda? I panda si fanno in 4 per 4!', '990c4522f3aa716e2277f22fdfd04a7dd1c69f8d3e4bab37c2cd74372d0b337e'),
    ('Come va la crescita? Alla grande!', '8643d8af925174f9908c076bae279e079c6764ee1cf715800c8d349b82c9ea0d'),
    ('Perché i tassi hanno paura? Tutti vogliono abolire le tasse!', 'a35a69b331948b8e05e76870f9ca6861d4bd8c555df9b91b43e75375d7803e69'),
    ('Sei un astrologo grasso? Ci vai giù pesante con la Bilancia!', '664da8d224531c7ab34b4ce6ace11b900e90f06145eba6547e2decd17fea0223'),
    ('Cenerentola è uscita di prigione: l''ho vista a piede libero!', '77c9649dabe5f0b9405227326ad1dbd67a8cc85857fd4f8eec41b35a1f46a778'),
    ('I bambini mi capiscono al volo. Firmato: la cicogna!', 'e98761ffa331cbedc4abe27898bf0c088e863f0609b244e8b4d368c9945e7cd7'),
    ('«Cameriere, avete cosce di rana?» «Non sono mica un nuotatore!»', '288d46545140db4691f37000554a526f0012bd918e1d1bb69f224e4ac1aaa1b0'),
    ('Storia: cosa ha scoperto Colombo? Di essere un volatile.', 'e6e65ae498979b387f7939b15728c5e448ad9b923a644007039ec0da00e053f0'),
    ('Sei sano come un pesce? Ma anche i pesci muoiono!', '95629035e476e76443bd747e48c7584ff3250a6c7fd11dd6aa50ccac8f751383'),
    ('«Cameriere, sul piatto non c''è niente!» «È un antipasto.»', '12f8846b719ac410aa3d05c52ec4c3f19636972f5752fd90d929bdc6f5e2c479'),
    ('Perché ti dividi con tutti? Sono una divisione!', '0c47638296465b16770b7346e8351abcca4dd25d2d256f51d267a3c4bed530c6'),
    ('Perché il topo è il migliore? È il top!', 'c68334231b606e02fe27cfd3fc7c56e4e320f5165b1dd5006cff71adcb3c510b'),
    ('La maestra ha chiesto a mio figlio: «Cosa sono le lacrime?» E si è messo a piangere!', 'c999ece2e894591412de60476ce80c4126a32ff91c58816f803681c48a8025a0'),
    ('L''animale che parlerebbe? L''arma-dillo!', 'adcb3c234c63cbe2d300c632df504998075bcb62cd8e4aac62e2c9da7b200b10'),
    ('In albergo: «Vorrei una camera con vista!» «Le mando l''oculista.»', '9012c351dadcc8af8a078eafbfda00c6f62deb367e9b0d2b64f823dd7d212d4e'),
    ('Cosa pensi dei soldi? Ne ho le scatole piene!', '229294809349b0159b1f5598eda283e69c2267ffe4470ea45dd492e27993f242'),
    ('Come ti senti? Con le orecchie!', '967e9c4b94b9be437a1aebbe2199cfaac5f759a92f9fb888fd5835fc71971865'),
    ('Un cuoco non trova la spezia? Dategli una carta geografica!', '26fc8abb16014c8573bc8340980b5b4e665f8b3504f929fca48ff8190260152f'),
    ('Tu capisci sempre al volo? Allora non capisci a terra!', '0a19c3df867e863ab3d17b64a21c588333f8e75c4eaf24913e0067fb030efa40'),
    ('Sono sempre stato un ottimo detersivo: sono Svelto!', 'a757507c6f526fab437f847749e385b822c69670fa8afae91fdaa8e6013273d6'),
    ('Questo vestito toglie il respiro? È lo smoking!', 'b22825616e1e186d0e01e54fdb762d8d7e50a8efff599c60061f0295e5da6dd3'),
    ('Un chicco di riso si mette a ridere: fa un sor-riso!', '796fa7a4b979fcfa87b98aa3c841f89bb4ec4951e7a8637bf1105f534c9081bd'),
    ('Il mio gatto sta sempre sulla finestra: è persiano!', '7fb3f3bced38e4edec98fffc04599c324d09cb59da3e04a2d22073e12b05f9f6'),
    ('I fantasmi sono degli ottimi comici: sono spiritosi!', '74a43a98a0c7ec0c3c332a4634f24bd3c1c7e7d3f2f77b3721c495ff51c7c1ae'),
    ('Ho trovato un triangolo su dei pantaloni: è il Triangolo delle Bermuda!', 'e114901c44f888e5aaa295e3491915cfc2ecfce3507c06b3d44ce095085c8ed7'),
    ('In quale religione credono i pelati? Il calvinismo.', '7f481978e13478982ae34856d22029610cbfb00007709cba7d2b7f5950b3a32d'),
    ('È morto il proprietario dell''azienda BIC: ci ha lasciato le penne!', 'bfc6aa655d1692ef9a83ec97669cc8b1b1409cd2400557f809ed953c0d9655c6'),
    ('Un pescatore si è fatto male navigando in internet: è caduto nella rete!', '6349fedf62384fad2bf85caa7b40e71aff1d4892e4012b077891fc6722681baf'),
    ('Andrea e Luca sono al bar. Andrea dice: «Quando è il tuo onomastico? Il mio è il 30 novembre.» Luca alza il bicchierino e dice: «Non lo so, so solo che per me ogni giorno è Sambuca.»', '05215516dda000d342e8dced616c93b196519e289d419a8db241f7903ec72fd1'),
    ('Il limone dice al pomodoro: «Il mio colore è più bello del tuo perché si avvicina al colore dell''oro.» E il pomodoro risponde: «E io cosa dovrei dire? Sono già un pomod-oro!»', 'a2e3bd7cdc4c52a4f6175426cafaabfa81efaaf2d5b9ca9591b1508a114eaa3d'),
    ('Sai cos''è una mozzarella? Una bufala!', '12a6858e797e6d1446f5fcbb97f631ec9542a042c04e606544838b29021b9fdb')
)
INSERT INTO public.telfy_jokes
  (text, kind, language, source, source_hash, active, origin, source_url, permission_note)
SELECT c.text, 'freddura', 'it', 'Raccolta di Algeri Luca', c.source_hash, true,
  'authorized', 'https://www.barzellette.net/battute-freddure.html',
  'File Battute_estratte_pasted-3.md caricato da Algeri Luca e richiesto per Battute il 18 novembre 2026; importazione del file fornito, nessuna acquisizione automatica dal sito.'
FROM candidates c
WHERE NOT EXISTS (
  SELECT 1 FROM public.telfy_jokes j
  WHERE j.source_hash = c.source_hash
    OR regexp_replace(lower(j.text), '[^[:alnum:]]', '', 'g')
       = regexp_replace(lower(c.text), '[^[:alnum:]]', '', 'g')
)
ON CONFLICT (source_hash) DO NOTHING
RETURNING id, text;
