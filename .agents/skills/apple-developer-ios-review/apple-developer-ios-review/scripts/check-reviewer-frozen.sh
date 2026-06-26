#!/usr/bin/env bash
# Verifica che l'account reviewer Apple (review@eterny.demo) sia su piano FROZEN
# scaduto e attivo, così tutti i pulsanti "Abbonati" restano visibili.
#
# Exit code 0 = OK (puoi procedere a scrivere la risposta al Resolution Center)
# Exit code 1 = NON OK (correggi prima di rispondere ad Apple)
#
# Richiede le PG* env vars (Lovable Cloud managed psql access).

set -euo pipefail

REVIEWER_EMAIL="${REVIEWER_EMAIL:-review@eterny.demo}"

if [ -z "${PGHOST:-}" ]; then
  echo "❌ PGHOST non impostato: non posso interrogare il DB. Abilita 'Read database' in Lovable Cloud." >&2
  exit 1
fi

ROW=$(psql -At -F '|' -c "
  SELECT s.plan, s.is_active, s.expires_at
  FROM profiles p
  JOIN LATERAL (
    SELECT * FROM subscriptions sub
    WHERE sub.user_id = p.user_id
    ORDER BY sub.created_at DESC
    LIMIT 1
  ) s ON true
  WHERE p.email = '${REVIEWER_EMAIL}';
")

if [ -z "$ROW" ]; then
  echo "❌ Nessun profilo trovato per ${REVIEWER_EMAIL}." >&2
  exit 1
fi

PLAN=$(echo "$ROW" | cut -d'|' -f1)
IS_ACTIVE=$(echo "$ROW" | cut -d'|' -f2)
EXPIRES_AT=$(echo "$ROW" | cut -d'|' -f3)

echo "Reviewer: ${REVIEWER_EMAIL}"
echo "  plan       = ${PLAN}"
echo "  is_active  = ${IS_ACTIVE}"
echo "  expires_at = ${EXPIRES_AT}"

EXPIRED=$(psql -At -c "SELECT (TIMESTAMPTZ '${EXPIRES_AT}' < now())")

if [ "$PLAN" != "frozen" ] || [ "$EXPIRED" != "t" ]; then
  cat >&2 <<EOF
❌ Account reviewer NON in stato FROZEN scaduto.
   Apple non vedrebbe i pulsanti "Abbonati" → rejection 2.1(b) garantita.

   Correggi con una migration:
     UPDATE subscriptions SET is_active=false, updated_at=now()
     WHERE user_id=(SELECT user_id FROM profiles WHERE email='${REVIEWER_EMAIL}')
       AND is_active=true;

     INSERT INTO subscriptions (user_id, plan, storage_limit_gb, price_yearly,
                                starts_at, expires_at, is_active)
     SELECT user_id, 'frozen', 0, 0, now(), now() - interval '1 day', true
     FROM profiles WHERE email='${REVIEWER_EMAIL}';
EOF
  exit 1
fi

echo "✅ Reviewer è FROZEN scaduto: puoi procedere a scrivere la risposta al Resolution Center."
