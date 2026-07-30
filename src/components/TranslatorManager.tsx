import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Languages, ArrowRightLeft, Loader2, Copy, Check, Volume2, Mic, MicOff,
  FileText, Trash2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const TRANSLATE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/translate`;

interface TranslationLang {
  code: string;
  name: string;
  flag: string;
}

const LANGUAGES: TranslationLang[] = [
  { code: "auto", name: "Rileva automaticamente", flag: "🌐" },
  { code: "Italian", name: "Italiano", flag: "🇮🇹" },
  { code: "English", name: "English", flag: "🇬🇧" },
  { code: "Spanish", name: "Español", flag: "🇪🇸" },
  { code: "French", name: "Français", flag: "🇫🇷" },
  { code: "German", name: "Deutsch", flag: "🇩🇪" },
  { code: "Portuguese", name: "Português", flag: "🇵🇹" },
  { code: "Chinese", name: "中文", flag: "🇨🇳" },
  { code: "Japanese", name: "日本語", flag: "🇯🇵" },
  { code: "Korean", name: "한국어", flag: "🇰🇷" },
  { code: "Arabic", name: "العربية", flag: "🇸🇦" },
  { code: "Russian", name: "Русский", flag: "🇷🇺" },
  { code: "Hindi", name: "हिन्दी", flag: "🇮🇳" },
  { code: "Turkish", name: "Türkçe", flag: "🇹🇷" },
  { code: "Dutch", name: "Nederlands", flag: "🇳🇱" },
  { code: "Polish", name: "Polski", flag: "🇵🇱" },
  { code: "Swedish", name: "Svenska", flag: "🇸🇪" },
  { code: "Romanian", name: "Română", flag: "🇷🇴" },
  { code: "Ukrainian", name: "Українська", flag: "🇺🇦" },
];

const TARGET_LANGUAGES = LANGUAGES.filter(l => l.code !== "auto");

const TranslatorManager = () => {
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("English");
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();

  const streamTranslate = useCallback(async (text: string, target: string, source?: string) => {
    if (!text.trim()) return;
    setIsTranslating(true);
    setTranslatedText("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Devi effettuare l'accesso per usare il traduttore.");
      }

      const resp = await fetch(TRANSLATE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          text,
          targetLang: target,
          sourceLang: source === "auto" ? undefined : source,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Translation failed" }));
        throw new Error(err.error || `Error ${resp.status}`);
      }


      if (!resp.body) throw new Error("No response body");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              accumulated += content;
              setTranslatedText(accumulated);
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      // Final flush
      if (buffer.trim()) {
        for (let raw of buffer.split("\n")) {
          if (!raw) continue;
          if (raw.endsWith("\r")) raw = raw.slice(0, -1);
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              accumulated += content;
              setTranslatedText(accumulated);
            }
          } catch { /* ignore */ }
        }
      }
    } catch (e: any) {
      toast({
        title: "Errore traduzione",
        description: e.message || "Traduzione fallita",
        variant: "destructive",
      });
    } finally {
      setIsTranslating(false);
    }
  }, [toast]);

  const handleTranslate = () => streamTranslate(sourceText, targetLang, sourceLang);

  const handleSwapLanguages = () => {
    if (sourceLang === "auto") return;
    const newSource = targetLang;
    const newTarget = sourceLang;
    setSourceLang(newSource);
    setTargetLang(newTarget);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  const handleCopy = async () => {
    if (!translatedText) return;
    await navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = (text: string, lang: string) => {
    if (!text || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const langMap: Record<string, string> = {
      Italian: "it-IT", English: "en-US", Spanish: "es-ES", French: "fr-FR",
      German: "de-DE", Portuguese: "pt-PT", Chinese: "zh-CN", Japanese: "ja-JP",
      Korean: "ko-KR", Arabic: "ar-SA", Russian: "ru-RU", Hindi: "hi-IN",
      Turkish: "tr-TR", Dutch: "nl-NL", Polish: "pl-PL", Swedish: "sv-SE",
      Romanian: "ro-RO", Ukrainian: "uk-UA",
    };
    utter.lang = langMap[lang] || "en-US";
    window.speechSynthesis.speak(utter);
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ title: "Non supportato", description: "Il riconoscimento vocale non è disponibile su questo browser.", variant: "destructive" });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    const langMap: Record<string, string> = {
      auto: "it-IT", Italian: "it-IT", English: "en-US", Spanish: "es-ES",
      French: "fr-FR", German: "de-DE", Portuguese: "pt-PT",
    };
    recognition.lang = langMap[sourceLang] || "it-IT";

    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setSourceText(transcript);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
    recognitionRef.current = recognition;
    setIsListening(true);
  };

  const handleClear = () => {
    setSourceText("");
    setTranslatedText("");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Languages className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-display font-bold">Traduttore</h3>
      </div>

      <Tabs defaultValue="text" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="text" className="text-xs sm:text-sm">
            <FileText className="h-3 w-3 mr-1" /> Testo
          </TabsTrigger>
          <TabsTrigger value="voice" className="text-xs sm:text-sm">
            <Mic className="h-3 w-3 mr-1" /> Voce
          </TabsTrigger>
          <TabsTrigger value="document" className="text-xs sm:text-sm">
            <FileText className="h-3 w-3 mr-1" /> Documento
          </TabsTrigger>
        </TabsList>

        {/* All three tabs share the same translation core */}
        <TabsContent value="text" className="space-y-3 mt-3">
          <TranslationCore
            sourceText={sourceText}
            setSourceText={setSourceText}
            translatedText={translatedText}
            sourceLang={sourceLang}
            setSourceLang={setSourceLang}
            targetLang={targetLang}
            setTargetLang={setTargetLang}
            isTranslating={isTranslating}
            onTranslate={handleTranslate}
            onSwap={handleSwapLanguages}
            onCopy={handleCopy}
            onSpeak={handleSpeak}
            onClear={handleClear}
            copied={copied}
            placeholder="Scrivi o incolla il testo da tradurre..."
            rows={6}
          />
        </TabsContent>

        <TabsContent value="voice" className="space-y-3 mt-3">
          <div className="flex justify-center mb-2">
            <Button
              variant={isListening ? "destructive" : "outline"}
              size="lg"
              onClick={toggleVoiceInput}
              className="gap-2"
            >
              {isListening ? <MicOff className="h-5 w-5 animate-pulse" /> : <Mic className="h-5 w-5" />}
              {isListening ? "Stop Ascolto" : "Parla per tradurre"}
            </Button>
          </div>
          {isListening && (
            <p className="text-xs text-center text-muted-foreground animate-pulse">
              🎙️ Sto ascoltando... parla ora
            </p>
          )}
          <TranslationCore
            sourceText={sourceText}
            setSourceText={setSourceText}
            translatedText={translatedText}
            sourceLang={sourceLang}
            setSourceLang={setSourceLang}
            targetLang={targetLang}
            setTargetLang={setTargetLang}
            isTranslating={isTranslating}
            onTranslate={handleTranslate}
            onSwap={handleSwapLanguages}
            onCopy={handleCopy}
            onSpeak={handleSpeak}
            onClear={handleClear}
            copied={copied}
            placeholder="Il testo riconosciuto apparirà qui..."
            rows={4}
            autoTranslateOnStop={!isListening && sourceText.length > 0}
          />
        </TabsContent>

        <TabsContent value="document" className="space-y-3 mt-3">
          <TranslationCore
            sourceText={sourceText}
            setSourceText={setSourceText}
            translatedText={translatedText}
            sourceLang={sourceLang}
            setSourceLang={setSourceLang}
            targetLang={targetLang}
            setTargetLang={setTargetLang}
            isTranslating={isTranslating}
            onTranslate={handleTranslate}
            onSwap={handleSwapLanguages}
            onCopy={handleCopy}
            onSpeak={handleSpeak}
            onClear={handleClear}
            copied={copied}
            placeholder="Incolla qui il contenuto del documento da tradurre..."
            rows={10}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

/* ─── Shared Translation Core ─────────────────────────────────────────────── */

interface TranslationCoreProps {
  sourceText: string;
  setSourceText: (v: string) => void;
  translatedText: string;
  sourceLang: string;
  setSourceLang: (v: string) => void;
  targetLang: string;
  setTargetLang: (v: string) => void;
  isTranslating: boolean;
  onTranslate: () => void;
  onSwap: () => void;
  onCopy: () => void;
  onSpeak: (text: string, lang: string) => void;
  onClear: () => void;
  copied: boolean;
  placeholder: string;
  rows: number;
  autoTranslateOnStop?: boolean;
}

const TranslationCore = ({
  sourceText, setSourceText, translatedText,
  sourceLang, setSourceLang, targetLang, setTargetLang,
  isTranslating, onTranslate, onSwap, onCopy, onSpeak, onClear,
  copied, placeholder, rows,
}: TranslationCoreProps) => (
  <div className="space-y-3">
    {/* Language selectors */}
    <div className="flex items-center gap-2">
      <Select value={sourceLang} onValueChange={setSourceLang}>
        <SelectTrigger className="flex-1 h-9 text-xs sm:text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {LANGUAGES.map(l => (
            <SelectItem key={l.code} value={l.code}>
              {l.flag} {l.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        variant="ghost"
        size="icon"
        onClick={onSwap}
        disabled={sourceLang === "auto"}
        className="shrink-0"
      >
        <ArrowRightLeft className="h-4 w-4" />
      </Button>

      <Select value={targetLang} onValueChange={setTargetLang}>
        <SelectTrigger className="flex-1 h-9 text-xs sm:text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TARGET_LANGUAGES.map(l => (
            <SelectItem key={l.code} value={l.code}>
              {l.flag} {l.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>

    {/* Source text */}
    <div className="relative">
      <Textarea
        value={sourceText}
        onChange={(e) => setSourceText(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="resize-none pr-10"
      />
      {sourceText && (
        <div className="absolute top-2 right-2 flex flex-col gap-1">
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClear}>
            <Trash2 className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onSpeak(sourceText, sourceLang === "auto" ? "Italian" : sourceLang)}>
            <Volume2 className="h-3 w-3" />
          </Button>
        </div>
      )}
      <div className="flex justify-between items-center mt-1">
        <span className="text-[10px] text-muted-foreground">
          {sourceText.length} caratteri
        </span>
      </div>
    </div>

    {/* Translate button */}
    <Button
      onClick={onTranslate}
      disabled={!sourceText.trim() || isTranslating}
      className="w-full gap-2"
    >
      {isTranslating ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Traduzione in corso...
        </>
      ) : (
        <>
          <Languages className="h-4 w-4" />
          Traduci
        </>
      )}
    </Button>

    {/* Translated text */}
    {(translatedText || isTranslating) && (
      <div className="relative">
        <div className="min-h-[80px] p-3 rounded-md border bg-muted/30 whitespace-pre-wrap text-sm">
          {translatedText || (
            <span className="text-muted-foreground italic">Traduzione in corso...</span>
          )}
        </div>
        {translatedText && (
          <div className="absolute top-2 right-2 flex gap-1">
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onSpeak(translatedText, targetLang)}>
              <Volume2 className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onCopy}>
              {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
            </Button>
          </div>
        )}
      </div>
    )}
  </div>
);

export default TranslatorManager;
