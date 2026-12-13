import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Upload, Loader2, CheckCircle2, AlertCircle, Trash2, CreditCard, IdCard, FileText, Lock, KeyRound } from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { encryptFile } from "@/lib/crypto";
import { createDocPin, loadDocPinRecord, unlockWithDocPin, type DocPinRecord } from "@/lib/docPin";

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
  rowId?: string;
  storagePath?: string;
  stato: 'idle' | 'processing' | 'encrypting' | 'uploading' | 'success' | 'error';
  errore?: string;
}

const CONFIG_DOCUMENTI: Record<TipoDocumento, { label: string; icon: React.ReactNode }> = {
  patente: { label: 'Patente di Guida', icon: <CreditCard className="h-5 w-5 text-primary" /> },
  carta_identita: { label: "Carta d'Identità", icon: <IdCard className="h-5 w-5 text-primary" /> },
  codice_fiscale: { label: 'Tessera Sanitaria', icon: <FileText className="h-5 w-5 text-primary" /> },
};

const statoIniziale = (): Record<TipoDocumento, StatoDocumento> => ({
  patente: { tipo: 'patente', nomeFile: '', datiEstratti: null, stato: 'idle' },
  carta_identita: { tipo: 'carta_identita', nomeFile: '', datiEstratti: null, stato: 'idle' },
  codice_fiscale: { tipo: 'codice_fiscale', nomeFile: '', datiEstratti: null, stato: 'idle' },
});

async function encryptDati(dati: DatiEstratti, key: CryptoKey): Promise<{ enc: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(dati)));
  return { enc: ivToBase64(new Uint8Array(buf)), iv: ivToBase64(iv) };
}

async function decryptDati(raw: unknown, key: CryptoKey): Promise<DatiEstratti | null> {
  const r = raw as { enc?: string; iv?: string } | null;
  if (!r?.enc || !r.iv) return null;
  try {
    const b = (x: string) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(r.iv) }, key, b(r.enc));
    return JSON.parse(new TextDecoder().decode(plain)) as DatiEstratti;
  } catch { return null; }
}

function ivToBase64(iv: Uint8Array): string {
  let binary = '';
  iv.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary);
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Lettura file non riuscita'));
    reader.readAsDataURL(file);
  });
}

export function GestioneDocumentiDigitalTwin() {
  const [statoDocumenti, setStatoDocumenti] = useState<Record<TipoDocumento, StatoDocumento>>(statoIniziale);
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null);
  const [pinRecord, setPinRecord] = useState<DocPinRecord | null>(null);
  const [pinLoading, setPinLoading] = useState(true);
  const [pin, setPin] = useState('');
  const [pinConferma, setPinConferma] = useState('');
  const [pinErrore, setPinErrore] = useState<string | null>(null);
  const [pinBusy, setPinBusy] = useState(false);

  const inputRif = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    let cancelled = false;
    loadDocPinRecord()
      .then((record) => { if (!cancelled) setPinRecord(record); })
      .finally(() => { if (!cancelled) setPinLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const caricaDocumenti = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from('documenti_gemello')
      .select('id, tipo, nome_file, storage_path, dati')
      .eq('user_id', user.id)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false });
    if (!data || !cryptoKey) return;
    const decrypted = await Promise.all(data.map(async (row) => {
      const raw = row.dati as { enc?: string } | null;
      if (raw && !raw.enc && Object.keys(raw).length) {
        // Legacy plaintext row: encrypt it in place so details stay behind the PIN
        const enc = await encryptDati(raw as DatiEstratti, cryptoKey);
        await supabase.from('documenti_gemello').update({ dati: enc as never }).eq('id', row.id);
        return raw as DatiEstratti;
      }
      return decryptDati(raw, cryptoKey);
    }));
    setStatoDocumenti((prev) => {
      const next = { ...prev };
      for (const [idx, row] of data.entries()) {
        const tipo = row.tipo as TipoDocumento;
        if (!next[tipo] || next[tipo].rowId) continue;
        next[tipo] = {
          tipo,
          nomeFile: row.nome_file,
          datiEstratti: decrypted[idx],
          rowId: row.id,
          storagePath: row.storage_path,
          stato: 'success',
        };
      }
      return next;
    });
  }, [cryptoKey]);

  useEffect(() => {
    if (cryptoKey) void caricaDocumenti();
  }, [cryptoKey, caricaDocumenti]);

  const aggiornaStato = (tipo: TipoDocumento, updates: Partial<StatoDocumento>) => {
    setStatoDocumenti(prev => ({ ...prev, [tipo]: { ...prev[tipo], ...updates } }));
  };

  const gestisciPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinErrore(null);
    if (!/^\d{6}$/.test(pin)) {
      setPinErrore('Il PIN deve avere 6 cifre.');
      return;
    }
    setPinBusy(true);
    try {
      if (pinRecord) {
        const key = await unlockWithDocPin(pin, pinRecord);
        if (!key) { setPinErrore('PIN errato.'); return; }
        setCryptoKey(key);
      } else {
        if (pin !== pinConferma) { setPinErrore('I due PIN non coincidono.'); return; }
        const key = await createDocPin(pin);
        setPinRecord(await loadDocPinRecord());
        setCryptoKey(key);
      }
      setPin('');
      setPinConferma('');
    } catch {
      setPinErrore('Operazione non riuscita. Riprova.');
    } finally {
      setPinBusy(false);
    }
  };

  const gestisciSelezioneFile = async (tipo: TipoDocumento, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !cryptoKey) return;

    aggiornaStato(tipo, { stato: 'processing', nomeFile: file.name, errore: undefined });

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!user || !accessToken) throw new Error('Utente non autenticato');

      // 1. Lettura AI del documento
      const imageDataUrl = await fileToDataUrl(file);
      const { data: aiData, error: aiError } = await supabase.functions.invoke('read-document', {
        body: { imageDataUrl, tipo },
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (aiError) throw new Error(aiError.message);
      if (aiData?.error) throw new Error(aiData.error);
      const datiEstratti: DatiEstratti = aiData?.dati ?? {};
      aggiornaStato(tipo, { datiEstratti });

      // 2. Crittografia lato client con la chiave derivata dal PIN
      aggiornaStato(tipo, { stato: 'encrypting' });
      const { encryptedBuffer, iv } = await encryptFile(file, cryptoKey);

      const blobCrittato = new Blob([new Uint8Array(encryptedBuffer)], { type: 'application/octet-stream' });
      const storagePath = `users/${user.id}/${tipo}_${Date.now()}.enc`;

      // 3. Upload nel vault privato
      aggiornaStato(tipo, { stato: 'uploading' });
      const { error: uploadError } = await supabase.storage
        .from('digital-twin-docs')
        .upload(storagePath, blobCrittato, { contentType: 'application/octet-stream', upsert: true });
      if (uploadError) throw uploadError;

      // 4. Metadati (IV incluso, serve per decrittare)
      const { data: inserted, error: dbError } = await supabase.from('documenti_gemello').insert({
        user_id: user.id,
        tipo,
        nome_file: file.name,
        storage_path: storagePath,
        iv: ivToBase64(iv),
        dati: (await encryptDati(datiEstratti, cryptoKey)) as never,
      }).select('id').single();
      if (dbError) throw dbError;

      aggiornaStato(tipo, { stato: 'success', rowId: inserted?.id, storagePath });
    } catch (err) {
      console.error(err);
      const messaggio = err instanceof Error ? err.message : 'Errore durante il caricamento.';
      aggiornaStato(tipo, { stato: 'error', errore: messaggio });
    }
  };

  const rimuoviDocumento = async (tipo: TipoDocumento) => {
    const corrente = statoDocumenti[tipo];
    try {
      if (corrente.storagePath) {
        await supabase.storage.from('digital-twin-docs').remove([corrente.storagePath]);
      }
      if (corrente.rowId) {
        await supabase.from('documenti_gemello').update({ is_deleted: true }).eq('id', corrente.rowId);
      }
    } catch (err) {
      console.error(err);
    }
    aggiornaStato(tipo, { stato: 'idle', nomeFile: '', datiEstratti: null, rowId: undefined, storagePath: undefined, errore: undefined });
    if (inputRif.current[tipo]) inputRif.current[tipo]!.value = '';
  };

  const getStatoBadge = (stato: StatoDocumento['stato']) => {
    switch (stato) {
      case 'success': return <Badge className="bg-green-600/20 text-green-500 border-green-600/30">Caricato e Criptato</Badge>;
      case 'error': return <Badge variant="destructive">Errore</Badge>;
      case 'uploading': return <Badge variant="secondary">Invio sicuro...</Badge>;
      case 'encrypting': return <Badge variant="secondary">Crittografia...</Badge>;
      case 'processing': return <Badge variant="secondary">Lettura AI...</Badge>;
      default: return null;
    }
  };

  if (pinLoading) {
    return (
      <div className="flex items-center justify-center gap-3 py-12 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Apertura cassaforte...
      </div>
    );
  }

  if (!cryptoKey) {
    return (
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lock className="h-5 w-5 text-primary" />
            {pinRecord ? 'Inserisci il PIN' : 'Crea il PIN dei documenti'}
          </CardTitle>
          <CardDescription>
            {pinRecord
              ? 'Il PIN a 6 cifre apre i tuoi documenti. Senza PIN nessuno può leggerli, nemmeno noi.'
              : 'Scegli un PIN a 6 cifre: protegge e cripta i tuoi documenti. Non è recuperabile, annotalo in un posto sicuro.'}
          </CardDescription>
        </CardHeader>
        <form onSubmit={gestisciPin}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="doc-pin">PIN (6 cifre)</Label>
              <Input
                id="doc-pin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                className="text-center text-2xl tracking-[0.5em]"
              />
            </div>
            {!pinRecord && (
              <div className="space-y-2">
                <Label htmlFor="doc-pin-2">Conferma PIN</Label>
                <Input
                  id="doc-pin-2"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  value={pinConferma}
                  onChange={(e) => setPinConferma(e.target.value.replace(/\D/g, ''))}
                  className="text-center text-2xl tracking-[0.5em]"
                />
              </div>
            )}
            {pinErrore && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" /> {pinErrore}
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={pinBusy}>
              {pinBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
              {pinRecord ? 'Sblocca' : 'Crea PIN'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-3">
        <p className="text-sm text-muted-foreground">Cassaforte aperta con il tuo PIN.</p>
        <Button variant="outline" size="sm" onClick={() => { setCryptoKey(null); setStatoDocumenti(statoIniziale()); }}>
          <Lock className="mr-2 h-4 w-4" /> Blocca
        </Button>
      </div>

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
                  Carica una foto: l'AI legge i dati e il file viene criptato con il tuo PIN prima del salvataggio.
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
                      {stato.stato === 'processing' && "Lettura dati con AI..."}
                      {stato.stato === 'encrypting' && "Crittografia end-to-end..."}
                      {stato.stato === 'uploading' && "Caricamento nel vault sicuro..."}
                    </span>
                  </div>
                )}

                {stato.stato === 'success' && (
                  <div className="space-y-3 rounded-lg border border-green-600/30 bg-green-600/5 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-green-500">
                      <CheckCircle2 className="h-4 w-4" />
                      Documento protetto
                    </div>
                    <dl className="space-y-1 text-sm">
                      {stato.datiEstratti?.nome && (
                        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Nome:</dt><dd className="font-medium">{stato.datiEstratti.nome}</dd></div>
                      )}
                      {stato.datiEstratti?.dataScadenza && (
                        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Scadenza:</dt><dd className="font-medium">{stato.datiEstratti.dataScadenza}</dd></div>
                      )}
                      {stato.datiEstratti?.numeroDocumento && (
                        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">N. Documento:</dt><dd className="font-medium">{stato.datiEstratti.numeroDocumento}</dd></div>
                      )}
                      {stato.datiEstratti?.codiceFiscale && (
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
    </div>
  );
}
