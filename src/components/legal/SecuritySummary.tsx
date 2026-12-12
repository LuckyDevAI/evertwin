import { useLanguage } from '@/hooks/useLanguage';

/** Shared user-facing security summary; keep claims verifiable and aligned with faq-chat SECURITY_SUMMARY. */
export default function SecuritySummary() {
  const { currentLanguage } = useLanguage();
  const it = currentLanguage === 'it';
  const items = it ? [
    ['Connessioni post-quantistiche', 'Il sito usa HTTPS con TLS 1.3 e scambio di chiavi ibrido X25519MLKEM768 (ML-KEM, NIST FIPS 203) quando il tuo browser lo supporta.'],
    ['Backup cifrati', 'I pacchetti di esportazione .gdtwin sono protetti con AES-256-GCM.'],
    ['Accesso protetto', 'Apple, Google, email e password; Face ID, impronta o passkey dove il dispositivo li supporta. La tua password Google non arriva mai a noi.'],
    ['Dati separati per account', 'Il database applica regole a livello di riga: ogni account vede e modifica solo i propri dati.'],
    ['Niente pubblicità né dati sanitari', 'Nessun tracciamento pubblicitario e nessuna raccolta di dati sanitari. Nessun indirizzo email esposto: l’assistenza passa dal modulo interno.'],
    ['AI sul dispositivo', 'Con AI Locale le conversazioni vengono elaborate sul tuo dispositivo, senza inviarle ai nostri server.'],
    ['Cancellazione definitiva', 'Puoi eliminare account e dati in autonomia da /delete-account. L’eliminazione è irreversibile e non dà diritto a rimborsi.'],
  ] : [
    ['Post-quantum connections', 'The site uses HTTPS with TLS 1.3 and hybrid X25519MLKEM768 key exchange (ML-KEM, NIST FIPS 203) when your browser supports it.'],
    ['Encrypted backups', '.gdtwin export packages are protected with AES-256-GCM.'],
    ['Protected sign-in', 'Apple, Google, email and password; Face ID, fingerprint or passkeys where your device supports them. Your Google password never reaches us.'],
    ['Per-account data isolation', 'Row-level database rules ensure each account can only read and change its own data.'],
    ['No ads tracking, no health data', 'No advertising tracking and no health data collection. No email addresses exposed: support goes through the in-app form.'],
    ['On-device AI', 'With Local AI, conversations are processed on your device without being sent to our servers.'],
    ['Permanent deletion', 'You can delete your account and data yourself at /delete-account. Deletion is irreversible and gives no right to any refund.'],
  ];
  return <section id="security" className="space-y-3 scroll-mt-24" aria-label={it ? 'Sicurezza' : 'Security'}>
    <h3 className="text-lg font-medium text-foreground">{it ? 'Come proteggiamo i tuoi dati' : 'How we protect your data'}</h3>
    <ul className="space-y-2">
      {items.map(([title, text]) => <li key={title} className="rounded-lg border border-border bg-secondary/30 p-3 text-sm">
        <strong className="block text-foreground">{title}</strong>
        <span className="text-muted-foreground">{text}</span>
      </li>)}
    </ul>
    <p className="text-xs text-muted-foreground">{it ? 'Nessun sistema è invulnerabile: queste misure riducono i rischi ma non li eliminano del tutto.' : 'No system is invulnerable: these measures reduce risk but cannot remove it entirely.'}</p>
  </section>;
}
