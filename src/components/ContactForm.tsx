import { useLanguage } from "@/hooks/useLanguage";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Send, CheckCircle2 } from "lucide-react";

interface ContactFormProps {
  target?: "info" | "support";
  defaultSubject?: string;
  defaultMessage?: string;
  context?: string;
  onSent?: () => void;
}

const ContactForm = ({
  target = "info",
  defaultSubject = "",
  defaultMessage = "",
  context,
  onSent,
}: ContactFormProps) => {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState(defaultMessage);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-contact-message", {
        body: { name, email, subject, message, target, context },
      });
      if (error) {
        const detail = (error as { context?: { text?: () => Promise<string> } })?.context?.text
          ? await (error as { context: { text: () => Promise<string> } }).context.text()
          : error.message;
        console.error("send-contact-message failed:", detail);
        let msg = t("contact.error");
        try {
          const parsed = JSON.parse(detail as string);
          if (parsed?.error) msg = parsed.error;
        } catch { /* keep default */ }
        toast.error(msg);
        return;
      }
      if (data?.error) {
        toast.error(data.error);
        return;
      }
      setSent(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      toast.success(t("contact.success"));
      onSent?.();
    } catch (err) {
      console.error("send-contact-message error:", err);
      toast.error(t("contact.error"));
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-border bg-secondary/30 p-4">
        <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium">{t("contact.sent")}</p>
          <p className="text-muted-foreground">
            {t("contact.reply")}
          </p>
          <Button variant="ghost" size="sm" className="mt-2 px-0" onClick={() => setSent(false)}>
            {t("contact.another")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">{t("contact.name")}</Label>
          <Input
            id="contact-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-email">{t("contact.email")}</Label>
          <Input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            maxLength={200}
            autoComplete="email"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="contact-subject">{t("contact.subject")}</Label>
        <Input
          id="contact-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
          minLength={2}
          maxLength={200}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="contact-message">{t("contact.message")}</Label>
        <Textarea
          id="contact-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          minLength={10}
          maxLength={5000}
          rows={5}
        />
      </div>
      <Button type="submit" disabled={sending} className="w-full sm:w-auto">
        {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        <span className="ml-2">{sending ? t("contact.sending") : t("contact.send")}</span>
      </Button>
      <p className="text-xs text-muted-foreground">
        {t("contact.destination")} {target === "support" ? "support@mailcripty.com" : "info@mailcripty.com"}.
      </p>
    </form>
  );
};

export default ContactForm;
