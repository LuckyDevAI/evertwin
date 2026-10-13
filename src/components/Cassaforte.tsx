import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { deriveKey } from "@/lib/crypto";
import { loadPreference, savePreference } from "@/lib/userPreferences";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { AlertTriangle, Copy, Download, Eye, EyeOff, Lock, Trash2, Upload, Plus } from "lucide-react";
import cassaforteIcon from "@/assets/icons3d/cassaforte.png";

const PREF_KEY = "cassaforte_key" as never;
const MAX_BYTES = 1024 * 1024 * 1024;
type KeyRecord = { salt: string; verifySalt: string; verification: string };
type Kind = "password" | "pin" | "keyword" | "master" | "nota" | "file";
type Payload = { title: string; username?: string; secret?: string; notes?: string; fileName?: string; mime?: string };
type Item = { id: string; kind: Kind; storage_path: string | null; size_bytes: number; created_at: string; data: Payload };

const KINDS: { id: Kind; label: string }[] = [
  { id: "password", label: "Password" },
  { id: "pin", label: "PIN" },
  { id: "keyword", label: "Keyword" },
  { id: "master", label: "Master password" },
  { id: "nota", label: "Nota segreta" },
  { id: "file", label: "File" },
];

const toB64 = (b: Uint8Array) => { let s = ""; b.forEach((x) => (s += String.fromCharCode(x))); return btoa(s); };
const fromB64 = (v: string) => Uint8Array.from(atob(v), (c) => c.charCodeAt(0));

async function verifyHash(pass: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), { name: "PBKDF2" }, false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new Uint8Array(salt), iterations: 150000, hash: "SHA-256" }, base, 256);
  return toB64(new Uint8Array(bits));
}
async function encBytes(key: CryptoKey, data: ArrayBuffer) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const out = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data);
  return { out, iv: toB64(iv) };
}
const decBytes = (key: CryptoKey, data: ArrayBuffer, iv: string) =>
  crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(fromB64(iv)) }, key, data);

const fmt = (n: number) => n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`;

export default function Cassaforte() {
  const [userId, setUserId] = useState<string | null>(null);
  const [record, setRecord] = useState<KeyRecord | null | undefined>(undefined);
  const [key, setKey] = useState<CryptoKey | null>(null);
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [kind, setKind] = useState<Kind>("password");
  const [form, setForm] = useState<Payload>({ title: "" });
  const [file, setFile] = useState<File | null>(null);
  const [shown, setShown] = useState<Record<string, boolean>>({});

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data.user?.id ?? null);
      setRecord(data.user ? await loadPreference<KeyRecord>(PREF_KEY) : null);
    })();
    const lock = () => { if (document.hidden) setKey(null); };
    document.addEventListener("visibilitychange", lock);
    return () => document.removeEventListener("visibilitychange", lock);
  }, []);

  const used = useMemo(() => items.reduce((s, i) => s + i.size_bytes, 0), [items]);

  async function loadItems(k: CryptoKey) {
    const { data, error } = await supabase.from("cassaforte_items").select("*").order("created_at", { ascending: false });
    if (error) return toast.error("Impossibile leggere la cassaforte");
    const out: Item[] = [];
    for (const r of data ?? []) {
      try {
        const plain = await decBytes(k, fromB64(r.payload).buffer as ArrayBuffer, r.iv);
        out.push({ id: r.id, kind: r.kind as Kind, storage_path: r.storage_path, size_bytes: Number(r.size_bytes), created_at: r.created_at, data: JSON.parse(new TextDecoder().decode(plain)) });
      } catch { /* skip */ }
    }
    setItems(out);
  }

  async function create() {
    if (pass.length < 5 || pass.length > 20) return toast.error("La chiave deve avere da 5 a 20 caratteri");
    if (pass !== pass2) return toast.error("Le due chiavi non coincidono");
    if (!ack) return toast.error("Conferma di aver capito l'avviso");
    setBusy(true);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const verifySalt = crypto.getRandomValues(new Uint8Array(16));
    const rec = { salt: toB64(salt), verifySalt: toB64(verifySalt), verification: await verifyHash(pass, verifySalt) };
    await savePreference(PREF_KEY, rec);
    const k = await deriveKey(pass, salt);
    setRecord(rec); setKey(k); setPass(""); setPass2(""); setItems([]); setBusy(false);
    toast.success("Cassaforte creata");
  }

  async function unlock() {
    if (!record) return;
    setBusy(true);
    const ok = (await verifyHash(pass, fromB64(record.verifySalt))) === record.verification;
    if (!ok) { setBusy(false); return toast.error("Chiave errata"); }
    const k = await deriveKey(pass, fromB64(record.salt));
    setKey(k); setPass(""); await loadItems(k); setBusy(false);
  }

  async function add() {
    if (!key || !userId) return;
    if (!form.title.trim()) return toast.error("Inserisci un titolo");
    if (kind === "file" && !file) return toast.error("Scegli un file");
    if (kind !== "file" && !form.secret?.trim()) return toast.error("Inserisci il contenuto segreto");
    setBusy(true);
    try {
      let storage_path: string | null = null;
      let size = 0;
      const payload: Payload = { ...form };
      if (kind === "file" && file) {
        if (used + file.size > MAX_BYTES) throw new Error("Spazio esaurito: massimo 1 GB");
        const { out, iv } = await encBytes(key, await file.arrayBuffer());
        storage_path = `${userId}/${crypto.randomUUID()}.bin`;
        const { error } = await supabase.storage.from("cassaforte").upload(storage_path, new Blob([out]), { contentType: "application/octet-stream" });
        if (error) throw error;
        payload.fileName = file.name; payload.mime = file.type; payload.secret = iv;
        size = out.byteLength;
      }
      const json = new TextEncoder().encode(JSON.stringify(payload));
      const { out, iv } = await encBytes(key, json.buffer as ArrayBuffer);
      size += out.byteLength;
      const { error } = await supabase.from("cassaforte_items").insert({ user_id: userId, kind, payload: toB64(new Uint8Array(out)), iv, storage_path, size_bytes: size });
      if (error) throw error;
      setForm({ title: "" }); setFile(null);
      await loadItems(key);
      toast.success("Salvato nella cassaforte");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Errore di salvataggio");
    }
    setBusy(false);
  }

  async function remove(it: Item) {
    if (!confirm(`Eliminare "${it.data.title}"? Non sarà recuperabile.`)) return;
    if (it.storage_path) await supabase.storage.from("cassaforte").remove([it.storage_path]);
    await supabase.from("cassaforte_items").delete().eq("id", it.id);
    setItems((p) => p.filter((x) => x.id !== it.id));
  }

  async function download(it: Item) {
    if (!key || !it.storage_path || !it.data.secret) return;
    const { data, error } = await supabase.storage.from("cassaforte").download(it.storage_path);
    if (error || !data) return toast.error("Download non riuscito");
    const plain = await decBytes(key, await data.arrayBuffer(), it.data.secret);
    const url = URL.createObjectURL(new Blob([plain], { type: it.data.mime || "application/octet-stream" }));
    const a = document.createElement("a"); a.href = url; a.download = it.data.fileName || "file"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  const Header = (
    <div className="flex flex-col items-center gap-2 text-center">
      <img src={cassaforteIcon} alt="Cassaforte" width={96} height={96} className="w-24 h-24" loading="lazy" />
      <h2 className="text-2xl font-bold">Cassaforte</h2>
      <p className="text-sm text-muted-foreground">File, password, PIN, keyword e master password cifrati sul tuo dispositivo. Massimo 1 GB.</p>
    </div>
  );

  if (record === undefined) return <div className="py-10 text-center text-muted-foreground">Caricamento…</div>;
  if (!userId) return <div className="py-10 text-center text-muted-foreground">Accedi per usare la Cassaforte.</div>;

  const Warning = (
    <div className="flex gap-3 rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm">
      <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
      <p><strong>Non dimenticare la chiave.</strong> Non viene salvata da nessuna parte: se la perdi, il contenuto della cassaforte non si potrà più vedere, nemmeno da noi.</p>
    </div>
  );

  if (!record) return (
    <div className="mx-auto max-w-md space-y-4 p-4">
      {Header}{Warning}
      <Input type="password" maxLength={20} placeholder="Scegli la chiave (5-20 caratteri)" value={pass} onChange={(e) => setPass(e.target.value)} />
      <Input type="password" maxLength={20} placeholder="Ripeti la chiave" value={pass2} onChange={(e) => setPass2(e.target.value)} />
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-5 w-5" checked={ack} onChange={(e) => setAck(e.target.checked)} />Ho capito: se dimentico la chiave perdo tutto il contenuto.</label>
      <Button className="w-full h-12" disabled={busy} onClick={create}><Lock className="mr-2 h-4 w-4" />Crea cassaforte</Button>
    </div>
  );

  if (!key) return (
    <div className="mx-auto max-w-md space-y-4 p-4">
      {Header}
      <Input type="password" maxLength={20} placeholder="Inserisci la chiave" value={pass} onChange={(e) => setPass(e.target.value)} onKeyDown={(e) => e.key === "Enter" && unlock()} autoFocus />
      <Button className="w-full h-12" disabled={busy || pass.length < 5} onClick={unlock}><Lock className="mr-2 h-4 w-4" />Apri cassaforte</Button>
      <p className="text-xs text-center text-muted-foreground">Ricorda: senza la chiave il contenuto non è recuperabile.</p>
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4">
      {Header}
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Spazio usato</span><span>{fmt(used)} / 1 GB</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${Math.min(100, (used / MAX_BYTES) * 100)}%` }} /></div>
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k.id} onClick={() => setKind(k.id)} className={`rounded-full px-3 py-2 text-sm border ${kind === k.id ? "bg-primary text-primary-foreground border-primary" : "border-border"}`}>{k.label}</button>
          ))}
        </div>
        <Input placeholder="Titolo (es. Banca, Wi-Fi casa…)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        {kind === "password" && <Input placeholder="Utente / email" value={form.username ?? ""} onChange={(e) => setForm({ ...form, username: e.target.value })} />}
        {kind === "file"
          ? <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          : kind === "nota"
            ? <Textarea placeholder="Contenuto segreto" value={form.secret ?? ""} onChange={(e) => setForm({ ...form, secret: e.target.value })} />
            : <Input placeholder="Valore segreto" value={form.secret ?? ""} onChange={(e) => setForm({ ...form, secret: e.target.value })} />}
        {kind !== "nota" && <Input placeholder="Note (facoltative)" value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />}
        <div className="flex gap-2">
          <Button className="flex-1 h-12" disabled={busy} onClick={add}>{kind === "file" ? <Upload className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}Salva</Button>
          <Button variant="outline" className="h-12" onClick={() => { setKey(null); setItems([]); }}><Lock className="mr-2 h-4 w-4" />Chiudi</Button>
        </div>
      </div>

      <div className="space-y-2">
        {items.length === 0 && <p className="text-center text-sm text-muted-foreground">La cassaforte è vuota.</p>}
        {items.map((it) => (
          <div key={it.id} className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold">{it.data.title}</p>
                <p className="text-xs text-muted-foreground">{KINDS.find((k) => k.id === it.kind)?.label}{it.kind === "file" ? ` · ${it.data.fileName} · ${fmt(it.size_bytes)}` : ""}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                {it.kind === "file"
                  ? <Button size="icon" variant="ghost" onClick={() => download(it)} aria-label="Scarica"><Download className="h-4 w-4" /></Button>
                  : <>
                      <Button size="icon" variant="ghost" onClick={() => setShown((s) => ({ ...s, [it.id]: !s[it.id] }))} aria-label="Mostra">{shown[it.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</Button>
                      <Button size="icon" variant="ghost" onClick={() => { navigator.clipboard.writeText(it.data.secret ?? ""); toast.success("Copiato"); }} aria-label="Copia"><Copy className="h-4 w-4" /></Button>
                    </>}
                <Button size="icon" variant="ghost" onClick={() => remove(it)} aria-label="Elimina"><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </div>
            {it.kind !== "file" && shown[it.id] && (
              <div className="mt-2 space-y-1 break-all rounded-lg bg-muted p-2 font-mono text-sm">
                {it.data.username && <p>👤 {it.data.username}</p>}
                <p className="whitespace-pre-wrap">{it.data.secret}</p>
                {it.data.notes && <p className="text-xs text-muted-foreground font-sans">{it.data.notes}</p>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
