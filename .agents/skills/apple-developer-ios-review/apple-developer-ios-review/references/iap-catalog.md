# Catalogo In-App Purchase Apple

Tutti i prodotti sono configurati in App Store Connect e validati lato server con App Store Server API v2.

## Abbonamenti annuali
- `com.eterny.argento.yearly`
- `com.eterny.oro.yearly`
- `com.eterny.platino.yearly`
- `com.eterny.palladio.yearly`
- `com.eterny.uranio.yearly`
- `com.eterny.plutonio.yearly`

## Lifetime
- `com.eterny.einstenio.lifetime`

## Regole di visualizzazione
- Su iOS nativo mostra solo i prodotti con `iapId` definito o `isLifetime === true`.
- Piani senza `iapId` devono essere filtrati su iOS nativo (vedi `FrozenPlans`, `PricingSection`).
- Su web e Android è possibile mostrare Stripe/Google Play.
- I pulsanti "Abbonati" devono rimanere sempre abilitati (vedi project memory [Biometric Access](mem://auth/biometric-access)).

## Test
- Usa l'account recensione su piano FROZEN per vedere tutti i pulsanti.
- Gli acquisti in Sandbox non addebitano la carta reale.
- Dopo un acquisto Sandbox, verifica che il backend riceva e validi la receipt con App Store Server API v2.