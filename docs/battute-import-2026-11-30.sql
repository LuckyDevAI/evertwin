-- Importazione dati, non migrazione dello schema.
-- File: battute-freddure-pag-50-59-2026-11-30.md, caricato da Algeri Luca il 30 novembre 2026.
-- 100 battute grezze, 70 ammesse dopo il filtro editoriale (volgarità, sesso, morte, religione, doppioni interni, testi troncati).
WITH candidates(text, source_hash) AS (
  VALUES
    ('Qual è il locale preferito di Messi, Suarez e Nejmar? Il Bar-Cellona!', '849be673792790a15a59752f07fa07ec56f3d2f5d2b877e6e42ea80931861bdf'),
    ('A scuola: - "cosa fate con il whisky in classe?" - "la classe non è acqua"', '1416e6860d9cdf4097cecd05365d41bf011014803a3518a72d7a333a5a64aa68'),
    ('Lezione di geografia: "dove si trova l''aquila?" ho alzato gli occhi al cielo!', '6422cc33e515d54fe03480bda28d0d4f6544bd0ee176ae41acf30efdcdedd372'),
    ('Se studi il latino che cosa studi? Un lato piccolo!', 'd6decc580cf62c543f126e714addd5559756e0724d976fcca7e7bd31c32d664d'),
    ('Chi ha paura di incontrare un coniglio? La carota!', '0d3052eaca18002769b30b005336123c54db7bcb1852692a4489b7b0b21e074f'),
    ('-"Mi dai le gocce per dormire?" - "neanche per sogno"', 'd9b439587cb5dbfd3fd00ba101012362a46ebb69907b8885b3d17a0096a89618'),
    ('Cosa è il di-abete? Un bellissimo albero!', '716d676299a1f1f602d89d53dfb9f6ecef206d7564ffe191abbb037849b7ec99'),
    ('Ho detto a un ladro: "sei superstizioso?" e lui: "credo alle combinazioni".', '8683cbef9edcf716bd09e8ec2ca680dfc95c40ccd905438ac2276ce4dca90fc5'),
    ('- "Mi può dire l''ora?" - "è l''una" - "ma c''è il sole!"', 'c333b9efce8bf8aa72f4076edb87d20da9418239a59e1aee78d4201ad9d43ce6'),
    ('Dove abita il ladro? In via di scampo!', '1d61da6ed7eee7ad39eee6477aab5b9353e82777dfcb110c1241d85e3af59b40'),
    ('Storia: Com''è stata sconfitta macedonia? Hanno mangiato il tiramisù!', '4572c69cd36300eacfc3edd107c88c562b862d20084e5e078f6ed8eea865d734'),
    ('Sei capace di trattenere un genio? Non sono una lampada!', '6022c8f6fb615372486b56f1932040d9e2c6c7f49847777bcc93a269a2999301'),
    ('- "Ti piace la formula uno?" - "non mi intendo di matematica"', 'f1fb3f28be4b3f88b52ea4fb39e8ca011e326b6099a08337deb1cc6b14bad564'),
    ('Sapete cosa dice la mamma di Jerry Scotty quando Jerry è malato? Jerry scotty!', '649a07994195c4309f91866f8c0d3f490622d32f5ddb9724ec53422fefd67888'),
    ('Principe: "Sai,oggi ho conosciuto la principessa della mia vita!" Barone: "ah bene! Cosa te lo fa pensare?" Principe: "vedi, ogni cosa che dico lei è sempre d''accordo, annuisce sempre è proprio quella giusta!" Barone: "ottimo! E come si chiama?" Principe: "Sissi, è la principessa Sissi!"', '05733a368173fe6325b9e0e4a92d7665b47d878ab3680039ffdca72aedb73f47'),
    ('Un fachiro mangia chiodini? Vuol dire che gli piacciono i funghi!', 'cdc14f736ae701f9e745a92df85c326534b010edf541667acdaf5c46b428c865'),
    ('Che cosa aspetta una pecora in sala parto? Un beeeebeeeeè.', '798c61385435ac0086423c316522137cf71f7b3415b9709f794f74dc68d8ff71'),
    ('Perché il nano beve sempre? Per sentirsi alticcio!', 'dbdab77b7a536f02b1d11c5040c063e63eb991c4cfa95367be1684e23415a0e4'),
    ('Cosa ha detto William Shakespeare davanti a un extraterrestre? Essere o non essere questo è il problema.', '127833e12203240fafe067685659ad740b3af7787f06ab08f97bd124ec2586e0'),
    ('Come si chiama la donna che ti ha mollato? Molly!', '4c3b1b51b9c4265f5f2c5852ec5195a84a64eafeef793c83851d03e5b1f3d019'),
    ('Astrologia: - "con chi va d''accordo la bilancia?" - "con i magri!"', '8d7c839254fb75ba72f8810322befb7e8d9859e582318c655c417b026d8824a3'),
    ('La smetti di vivere nelle favole? Sono cenerentola!', '9408a04737e8990160a2c4cba62168a2c5b470951a54d1b3d707bdf988b084e1'),
    ('Tutti mi dicono di piantarla! Io non faccio il giardiniere!', '3393f17861e84c6f8afbe14f673e9a2e71ceb46a30c684a766057bc1ac5c950d'),
    ('Ti chiami Iva? È un nome che ha prezzo!', '0812d440772ef3b01f06bb9f5fe8c409ce98b5b0ab7073253bfa7aca3a284947'),
    ('Vuoi fare discorsi che stanno in piedi? Parla di scarpe!', '36594218b02484ee3920711aa0b27052550985d61bba99d29f3edad65c7bed16'),
    ('Il posto dove danno peso ai clienti? La palestra!', 'd56e03c0017926c9afd70615992b02c40443777f957e405520739d20e3841629'),
    ('- "come ti chiami?" - " massimo e tu?" - " minimo!"', 'bd0d11bef05913d686f2fb63bbc688c403f7c0c6853b7c0beb5f05a214c0f82c'),
    ('Ti chiami franco? È un nome da soldi!', 'f4376a5488885ba23efe4549ca782b9bde160413f715712059a403c171759aac'),
    ('Antico Egitto il faraone dice alla faraona: "non ti piace vivere qua?" e lei: "no voglio andare a vivere in campagna"', '59b2f6e852e0a75433fe3b3afbf058075eaf1bb8722e225e05aa10f1df189632'),
    ('Come hai dormito scalatore? Ho dormito come un gran sasso!', '97557f59968ab45ae396bf911ad7f80835eb4f8e7de8ffd4806a402e01791431'),
    ('Ho saltato il pranzo! Non era alto!', '1d3cc8ebb48370e54ce150e320f02d9f81de14c77cb159a260e3fa3ad3b44135'),
    ('La materia per orologi: Contare!', 'ceb82639f6bb3d7b28655c1794920eee60c25a08ce30dbb416f22932d44df7d6'),
    ('Che cosa ti passa per la testa? Il pettine.', '464812924e91185e26c3a35981dcd337d2e2eb17c5f8d7cc9cfb4fd59540a246'),
    ('Gli animalisti contro la fiat! I panda si fanno in 4 per 4!', '137039f2e5cdf10128c6938df3454d6c58604d69867d69c705430f6639503002'),
    ('Il torero non va più nella corrida l''oroscopo ha detto che è l''anno del toro!', '4e69bf3d3d68351fb8b010c109c98ecb91167071c6d6692f152f9631dd984174'),
    ('Che cosa fai stallone? Sussurro a Robert Redford!', 'b8aeeeb812b356a23378781e562375827d95c85077a975e10878dca0d7c5c8ef'),
    ('Che cosa fa un pittore al polo nord? Un affresco!', '65e95512b7c9708c26688793d9a4751cfb9bab4f4013ad96710168af47a2423f'),
    ('È morto un water! Ha avuto un decesso!', 'e6c43c053b551a34991fb485488ae1dc896bd96896a4c935192d31fa4f09c3ef'),
    ('Il nome che non ha più gusto? Gustavo!', '011d3d7a02add518d63a7dfc48f215f188f55273f6baec3a74d57eb7809340eb'),
    ('Ti chiami Vera? È un nome realistico!', '60f76f489ba06933cdae391cb728a990b93107002784efa73b43f04ffe61b5d3'),
    ('Ti chiami giusto? È un nome corretto!', 'f6f86e97c08db5e6252a8437c1b26c9d6b7ec3a9a1b12adf58e0a04d6448ab10'),
    ('Vuoi diventare un analfabeta? Non ci vuole tanto studio.', 'ecce971f160e38cccacb5a7a3e41477d98f3e8a50ebdbf91b81a9dc21f4390c5'),
    ('Che cosa ha detto l''oculista a Tom Hanks? Vedi lontano un miglio verde!', '4acb130c46f908985390c03693e52e9536c4e416fd540be39baf4ca04daa8f43'),
    ('Vai mai per il sottile? Quando compero il filo!', '5095b4bf61d23c1d19f276996149e2d3406850e51ac1b36efa1634a777ae196b'),
    ('Cameriere avete riso? Ahahahahahahah!', 'cfcf8a94211ec525d57a30b4bcafa481de25e20f60f98cabc5dd535ad784f9ad'),
    ('Qual è lo stato che comincia per u? Perù!', '6a3df93e9b5ae29c4b28b1117ca1c18c8a808cbb3d8e55bc88c387e3b573d7ac'),
    ('La vita è bella! È solo un film!', '48ef1facf459407f7dd4726688f33cbaffdd146d48b0ae47d2b34d81069711e4'),
    ('Robin Williams hai un attimo? Ho un attimo fuggente!', '3f3a41e5e30a41d22e749dae8a9e165787d7a86b062c4db64293b72d6900b984'),
    ('Come si fa a capire se un cuoco è bravo? Vedi se sul piatto ci mette lo zampone!', 'a1089963c75101a81013a92abd40c5218dcc1bc12317dd680100c98da6e6b561'),
    ('Che cosa ha detto il figlio del pipistrello? Posso uscire stasera?', 'e4d1d97484639ea075a88b07ed16dcdec777ddf5463683993fb93b86ad5c9865'),
    ('Vuoi andare via per sempre dal polo nord? Vattene con freddezza!', '172e98fdd2008069af6d86513ff00bc3afd607cc6fb218d7e7aef25f36a2a1d8'),
    ('Sei portata per il salto in alto? Quando ho tanta paura!', '11ce476c1f4ee6d62bb8368e2f2e9a623a388f33b3aaa2638e454f8b4fae7ba0'),
    ('La persona che ti fa sentire meglio? L''otorino!', 'e6a6fb82ee3fc7b913f1af8670bdc9fbffbe7471d7ed2331bdf3acc1a4e6a35a'),
    ('Una donna è caduta ai miei piedi! Era inciampata!', '70e594724c19466bb6684bf1765722e54250c4d2d177ce80cc80f1d5b1ad8d62'),
    ('Qual è il tuo piatto forte? Il piatto che non si rompe!', 'b3aa65afdf949730a649d7b71535397d1f905acaa716b37e549bcc82273d79df'),
    ('Sai fare una cosa dalla a alla zeta? L''alfabeto!', '94cbd182c484564075f7e9c5fcaf2f5bfccf48aa76483729da58b9c73bdcf6ae'),
    ('Tra donne: - "ho conosciuto un uomo che è la fine del mondo!" - "e chi è?" - " Nostradamus"', '135f212aa2d384d4a91ae7f3a231a08d66e9d5de78165e99e9ca07d2dc272549'),
    ('L''infinito del verbo avere? Avere avere avere avere avere avere avere avere avere avere avere.', 'dce8439d2f72b8b470f1efaad1f5bc18c474d12385b5144a01de1c8400575f4d'),
    ('Dove vuoi andare a parare? In porta!', '0c2bc536576212f98a74785ca9235101c60ecdf56c0bc0667fd8566f6100d708'),
    ('Un caffè ha fatto la corte a un caffè! Alla fine si è espresso!', '59b41ceabcfc63228eb9eff92e8a5e72220a1068c00e9d9c3f7988911efe8250'),
    ('Che cosa ha detto un ristoratore a Mosè? Prepara 10 tavole!', '07f600d9fb5b437ad1ea016a8cc601599c7acf754e36e1d0934075eeb4faeb9a'),
    ('Che cosa dici a un marinaio che ti corteggia? Girare al largo!', '11979a803babe69fbce9dd95352f1b9d7dc720066eb614a4a305b4d09cae1759'),
    ('Che cosa fai quando hai le mani sporche? Me ne lavo le mani!', '1b6a7f5d36203a5560b8f168b1935c150194cc9e67f5c698fda14148aa72893a'),
    ('Dove puoi vedere una mosca che sta sempre ferma? In russia!', '139274e6d816f70863dfe8e469425d1296835bfd55a1758102f785218b67d5cb'),
    ('La cancelliera Merkel si occuperà di orto? Saranno cavoli di Bruxelles!', 'c84f9e45ab2ab96fe73c0d152ecba19efbdb97186d6edea10e70109335650395'),
    ('Mia moglie mi ha lasciato perché portavo una maschera! Mi ha lasciato a carnevale!', 'a1449504497616cb5e452d9e705654b80e5c7b2a16868a8a9911b5db806c2e32'),
    ('Hai un debole? Per forza!', '913b8b15d889fda6292aa2cc68307ef6f2c478df912785225aae2eb96ab72aab'),
    ('Vuoi compiere cento anni? Ci metterai un secolo!', '9963ee2b15a80fca864c72db6a5a06844ccbc6e85b5a7f9324e6f080565d827b'),
    ('Il tuo aspirapolvere è normale? No è folletto!', '47c5e372003aef163d8e9f2c1192e96a2eb69790ca403abfa8af9325fdce26e4'),
    ('Di notte ho sempre fame ecco perché dormo fra due guanciali!', '11dd7a59e20a975a5a4748ca668add48a33f8e6070428c1077b53a5201b5bf89')
)
INSERT INTO public.telfy_jokes
  (text, kind, language, source, source_hash, active, origin, source_url, permission_note)
SELECT c.text, 'freddura', 'it', 'Raccolta di Algeri Luca', c.source_hash, true,
  'authorized', 'https://www.barzellette.net/battute-freddure.html',
  'File battute-freddure-pag-50-59-2026-11-30.md caricato da Algeri Luca e richiesto per Battute; importazione del file fornito, nessuna acquisizione automatica dal sito.'
FROM candidates c
WHERE NOT EXISTS (
  SELECT 1 FROM public.telfy_jokes j
  WHERE j.source_hash = c.source_hash
    OR regexp_replace(lower(j.text), '[^[:alnum:]]', '', 'g')
       = regexp_replace(lower(c.text), '[^[:alnum:]]', '', 'g')
)
ON CONFLICT (source_hash) DO NOTHING
RETURNING id, text;
