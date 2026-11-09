-- Importazione dati, non migrazione dello schema.
-- File: battute-freddure-pag-20-29-2026-11-06.md, caricato da Algeri Luca.
-- Numeri originali 2, 57 e 73: testi nuovi dopo filtro editoriale e confronto
-- con il repertorio esistente. Nessuna modifica allo storico personale,
-- alle fonti automatiche o al calendario di generazione mensile.
WITH candidates(text, source_hash) AS (
  VALUES
    ('L''appetito cammina! Mi è passato l''appetito.', '630d809003315c630398e2f067ccb39127614b315cc0b141881928f3f652bdc6'),
    ('L''alternativa alle penne all''arrabbiata? Le penne alla felicità.', '9b1dcd204ee5b58e710269c7da61ae5e512cdd4a8e8b66d792f7f540af1edcb8'),
    ('Sparate sempre a zero? Sparate anche ad altri numeri.', '1ae58c7607a468b9ec2caf236389ce290b8059c6951da8a8a2ddffce689798c6')
)
INSERT INTO public.telfy_jokes
  (text, kind, language, source, source_hash, active, origin, source_url, permission_note)
SELECT c.text, 'freddura', 'it', 'Raccolta di Algeri Luca', c.source_hash, true,
  'authorized', 'https://www.barzellette.net/battute-freddure.html',
  'File battute-freddure-pag-20-29-2026-11-06.md caricato da Algeri Luca e richiesto per Battute il 9 novembre 2026; importazione del file fornito, nessuna acquisizione automatica dal sito.'
FROM candidates c
WHERE NOT EXISTS (
  SELECT 1 FROM public.telfy_jokes j
  WHERE j.source_hash = c.source_hash
    OR regexp_replace(lower(j.text), '[^[:alnum:]]', '', 'g')
       = regexp_replace(lower(c.text), '[^[:alnum:]]', '', 'g')
)
ON CONFLICT (source_hash) DO NOTHING
RETURNING id, text;