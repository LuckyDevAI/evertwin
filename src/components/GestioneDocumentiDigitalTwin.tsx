import React, { useState, useRef, useEffect } from 'react';
import { Upload, Loader2, CheckCircle2, AlertCircle, Trash2, CreditCard, IdCard, FileText } from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { encryptFile, deriveKey } from "@/lib/crypto";

// Tipi TypeScript
type TipoDocumento = 'patente' | 'carta_identita' | 'codice_fiscale';

interface DatiEstratti {
  nome?: string;
  dataScadenza?: string;
  numeroDocumento?: string;
  codiceFiscale?: string;
}

interface StatoDocumento {
  tipo: TipoDocumento;
  nomeFile: string;
  datiEstratti: DatiEstratti | null;
  stato: 'idle' | 'processing' | 'encrypting' | 'uploading' | 'success' | 'error';
  errore?: string;
}

const CONFIG_DOCUMENTI: Record<TipoDocumento, { label: string; icon: React.ReactNode }> = {
  patente: { label: 'Patente di Guida', icon: <CreditCard className="h-5 w-5 text-primary" /> },
  carta_identita: { label: "Carta d'Identità", icon: <IdCard className="h-5 w-5 text-primary" /> },
  codice_fiscale: { label: 'Tessera Sanitaria', icon: <FileText className="h-5 w-5 text-primary" /> },
};

// Converte l'IV in base64 per salvarlo nel DB
function ivToBase64(iv: Uint8Array): string {
  let binary = '';
  iv.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary);
}

export function GestioneDocumentiDigitalTwin() {
  const [statoDocumenti, setStatoDocumenti] = useState<Record<TipoDocumento, StatoDocumento>>({
    patente: { tipo: 'patente', nomeFile: '', datiEstratti: null, stato: 'idle' },
    carta_identita: { tipo: 'carta_identita', nomeFile: '', datiEstratti: null, stato: 'idle' },
    codice_fiscale: { tipo: 'codice_fiscale', nomeFile: '', datiEstratti: null, stato: 'idle' },
  });

  const inputRif = useRef<Record<string, HTMLInputElement | null>>({});

  // TODO: In produzione, questa chiave deve essere derivata in modo sicuro (es. master password utente)
  // e il salt deve essere recuperato dal database. Qui usiamo una chiave mock per l'esempio.
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null);

  useEffect(() => {
    // Inizializzazione fittizia della chiave (da sostituire con deriveKey reale)
    const initKey = async () => {
      const salt = window.crypto.getRandomValues(new Uint8Array(16));
      const key = await deriveKey("chiave_master_utente_sicura", salt);
      setCryptoKey(key);
    };
    initKey();
  }, []);

  const aggiornaStato = (tipo: TipoDocumento, updates: Partial<StatoDocumento>) => {
    setStatoDocumenti(prev => ({
      ...prev,
      [tipo]: { ...prev[tipo], ...updates }
    }));
  };

  // --- FUNZIONE PRINCIPALE DI UPLOAD ---
  const gestisciSelezioneFile = async (tipo: TipoDocumento, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !cryptoKey) return;

    aggiornaStato(tipo, { stato: 'processing', nomeFile: file.name, errore: undefined });

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Utente non autenticato');

      // 1. SIMULAZIONE ESTRAZIONE OCR/AI
      // In produzione: qui chiami la tua API AI (es. OpenAI Vision, Google Document AI)
      // oppure usi Tesseract.js lato client.
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simula rete
      const datiMock: DatiEstratti = {
        nome: "MARIO ROSSI",
        dataScadenza: "2030-05-12",
        numeroDocumento: "AB1234567",
        codiceFiscale: "RSSMRA80A01H501Z"
      };
      aggiornaStato(tipo, { datiEstratti: datiMock });

      // 2. CRITTAZIONE LATO CLIENT
      aggiornaStato(tipo, { stato: 'encrypting' });
      const { encryptedBuffer, iv } = await encryptFile(file, cryptoKey);

      const blobCrittato = new Blob([new Uint8Array(encryptedBuffer)], { type: 'application/octet-stream' });
      const nomeFileSicuro = `${tipo}_${Date.now()}.enc`;
      const storagePath = `users/${user.id}/${nomeFileSicuro}`;

      // 3. UPLOAD SU STORAGE PRIVATO
      aggiornaStato(tipo, { stato: 'uploading' });

      const { error: uploadError } = await supabase.storage
        .from('digital-twin-docs')
        .upload(storagePath, blobCrittato, {
          contentType: 'application/octet-stream',
          upsert: true
        });

      if (uploadError) throw uploadError;

      // 4. SALVATAGGIO METADATI NEL DATABASE (IV incluso, serve per decrittare)
      const { error: dbError } = await supabase.from('documenti_gemello').insert({
        user_id: user.id,
        tipo,
        nome_file: file.name,
        storage_path: storagePath,
        iv: ivToBase64(iv),
        dati: datiMock,
      });

      if (dbError) throw dbError;

      aggiornaStato(tipo, { stato: 'success' });

    } catch (err) {
      console.error(err);
      aggiornaStato(tipo, { stato: 'error', errore: 'Errore durante il caricamento o la crittografia.' });
    }
  };

  const rimuoviDocumento = (tipo: TipoDocumento) => {
    // TODO: eliminare anche il file dallo storage e la riga dal DB (soft-delete)
    aggiornaStato(tipo, { stato: 'idle', nomeFile: '', datiEstratti: null, errore: undefined });
    if (inputRif.current[tipo]) inputRif.current[tipo]!.value = '';
  };

  const getStatoBadge = (stato: StatoDocumento['stato']) => {
    switch (stato) {
      case 'success': return <Badge className="bg-green-600/20 text-green-500 border-green-600/30">Caricato e Criptato</Badge>;
      case 'error': return <Badge variant="destructive">Errore</Badge>;
      case 'uploading': return <Badge variant="secondary">Invio sicuro...</Badge>;
      case 'encrypting': return <Badge variant="secondary">Crittografia...</Badge>;
      case 'processing': return <Badge variant="secondary">Analisi AI...</Badge>;
      default: return null;
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {(Object.keys(CONFIG_DOCUMENTI) as TipoDocumento[]).map((tipo) => {
        const config = CONFIG_DOCUMENTI[tipo];
        const stato = statoDocumenti[tipo];
        const isBusy = ['processing', 'encrypting', 'uploading'].includes(stato.stato);

        return (
          <Card key={tipo} className="flex flex-col">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  {config.icon}
                  {config.label}
                </CardTitle>
                {getStatoBadge(stato.stato)}
              </div>
              <CardDescription>
                Carica un'immagine. I dati verranno estratti tramite AI e il file crittografato prima del salvataggio.
              </CardDescription>
            </CardHeader>

            <CardContent className="flex-1 space-y-4">
              <Input
                type="file"
                accept="image/*"
                className="hidden"
                ref={(el) => { inputRif.current[tipo] = el; }}
                onChange={(e) => gestisciSelezioneFile(tipo, e)}
                disabled={isBusy}
              />

              {stato.stato === 'idle' && (
                <button
                  type="button"
                  onClick={() => inputRif.current[tipo]?.click()}
                  className={cn(
                    "flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border",
                    "px-4 py-8 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                  )}
                >
                  <Upload className="h-6 w-6" />
                  Clicca per selezionare immagine
                </button>
              )}

              {isBusy && (
                <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-6">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">
                    {stato.stato === 'processing' && "Estrazione dati con AI..."}
                    {stato.stato === 'encrypting' && "Crittografia end-to-end..."}
                    {stato.stato === 'uploading' && "Caricamento nel vault sicuro..."}
                  </span>
                </div>
              )}

              {stato.stato === 'success' && stato.datiEstratti && (
                <div className="space-y-3 rounded-lg border border-green-600/30 bg-green-600/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-green-500">
                    <CheckCircle2 className="h-4 w-4" />
                    Dati estratti con successo
                  </div>
                  <dl className="space-y-1 text-sm">
                    <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Nome:</dt><dd className="font-medium">{stato.datiEstratti.nome}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Scadenza:</dt><dd className="font-medium">{stato.datiEstratti.dataScadenza}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted-foreground">N. Documento:</dt><dd className="font-medium">{stato.datiEstratti.numeroDocumento}</dd></div>
                    {stato.datiEstratti.codiceFiscale && (
                      <div className="flex justify-between gap-2"><dt className="text-muted-foreground">C.F.:</dt><dd className="font-medium">{stato.datiEstratti.codiceFiscale}</dd></div>
                    )}
                  </dl>
                  <p className="truncate text-xs text-muted-foreground">File: {stato.nomeFile}</p>
                </div>
              )}

              {stato.stato === 'error' && (
                <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {stato.errore}
                </div>
              )}
            </CardContent>

            <CardFooter>
              {stato.stato === 'success' ? (
                <Button variant="outline" className="w-full" onClick={() => rimuoviDocumento(tipo)}>
                  <Trash2 className="mr-2 h-4 w-4" /> Rimuovi
                </Button>
              ) : (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => inputRif.current[tipo]?.click()}
                  disabled={isBusy}
                >
                  {isBusy ? "Elaborazione..." : "Scegli file"}
                </Button>
              )}
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
