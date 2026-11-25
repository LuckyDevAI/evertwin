import { useState, useEffect } from "react";
import TermsAcceptanceDialog from "./TermsAcceptanceDialog";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Mail, Lock, Loader2, UserPlus, LogIn, Fingerprint, User, ShieldCheck, KeyRound } from "lucide-react";
import PhoneInput, { validatePhone } from "@/components/PhoneInput";
import { browserSupportsWebAuthn, authenticateWithBiometric, isPlatformAuthenticatorAvailable } from "@/lib/webauthn";
import { hasNativePasskeySupport } from "@/lib/nativePasskey";
import { useIsNativeApp, useIsNativeIOS } from "@/hooks/useIsNativeApp";
import { Checkbox } from "@/components/ui/checkbox";
import { OAUTH_PENDING_KEY, recordSessionStart } from "@/lib/authSession";

// Return an absolute same-origin URL to send the user to after auth,
// derived from ?redirect=/safe/path in the current URL. Falls back to origin.
// Preserves deep-links such as /.lovable/oauth/consent?authorization_id=...
function getPostAuthRedirectUri(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = new URLSearchParams(window.location.search).get("redirect");
    if (!raw || !raw.startsWith("/")) return window.location.origin;
    if (raw.startsWith("//") || raw.startsWith("/\\")) return window.location.origin;
    if (/^\/[a-z][a-z0-9+.-]*:/i.test(raw)) return window.location.origin;
    if (/[\s\x00-\x1f]/.test(raw)) return window.location.origin;
    return window.location.origin + raw;
  } catch {
    return window.location.origin;
  }
}

interface AuthFormProps {
  onSuccess?: () => void;
  variant?: "card" | "landing";
}

const AuthForm = ({ onSuccess, variant = "card" }: AuthFormProps) => {
  const isLanding = variant === "landing";
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<"google" | "apple" | "microsoft" | null>(null);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [nativePasskeyReady, setNativePasskeyReady] = useState(false);
  const [passkeyAvailable, setPasskeyAvailable] = useState(false);
  // Accesso con Face ID separato rimosso: biometria via Apple Sign-In / passkey.
  const [showTermsDialog, setShowTermsDialog] = useState(false);
  const [registeredUserName, setRegisteredUserName] = useState("");
  const [captchaChecked, setCaptchaChecked] = useState(false);
  const [captchaError, setCaptchaError] = useState(false);
  const isNative = useIsNativeApp();
  const isNativeIOS = useIsNativeIOS();
  // Hide Google sign-in on any iOS/iPadOS device and inside native wrappers —
  // Google blocks OAuth in iOS WebViews (disallowed_useragent / redirect_uri_mismatch)
  // and Apple App Review flagged this on iPad Air iPadOS 26.4.1.
  // Apple Sign-In is the preferred flow on iOS per App Store guidelines.
  const isIOS = typeof navigator !== 'undefined' && (() => {
    const ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/i.test(ua)) return true;
    // iPadOS 13+ reports as Mac; detect via touch support
    const hasTouch = (navigator as any).maxTouchPoints > 1 || 'ontouchend' in document;
    if (hasTouch && /Mac|Macintosh/i.test(ua)) return true;
    // iPadOS 26 may report platform differently — check UA-CH
    const platform = (navigator as any).userAgentData?.platform;
    if (hasTouch && (platform === 'macOS' || platform === 'iOS' || platform === 'iPadOS')) return true;
    return false;
  })();
  // Hide Google only on iOS/iPadOS native wrappers: Google blocks OAuth there.
  // Android must keep Google visible for Play review and Samsung devices.
  const hideGoogleSignIn = isNativeIOS || isIOS;

  // Restore last used email for biometric convenience
  useEffect(() => {
    setBiometricSupported(browserSupportsWebAuthn());
    const savedEmail = localStorage.getItem("eterny_last_email");
    if (savedEmail && !email) setEmail(savedEmail);
  }, []);

  // Passkey disponibili su web desktop + mobile browser e su native
  // (bridge WebToNative). Su iOS nativo il pulsante compare solo se il
  // wrapper espone il bridge Passkey (build con registerPasskey/authenticatePasskey).
  useEffect(() => {
    let cancelled = false;
    const nativeReady = isNative ? hasNativePasskeySupport() : false;
    setNativePasskeyReady(nativeReady);
    if (isNativeIOS) {
      // Bridge nativo o WebAuthn della WebView (iOS 16+).
      setPasskeyAvailable(nativeReady || browserSupportsWebAuthn());
      return;
    }
    // Mostra il pulsante ogni volta che il browser supporta WebAuthn
    // (chiavi di sicurezza incluse), anche senza autenticatore di piattaforma.
    if (browserSupportsWebAuthn()) setPasskeyAvailable(true);
    isPlatformAuthenticatorAvailable().then((ok) => {
      if (!cancelled && ok) setPasskeyAvailable(true);
    }).catch(() => { /* An unknown native check must not interrupt sign-in. */ });
    return () => {
      cancelled = true;
    };
  }, [isNative, isNativeIOS]);


  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();

    // CAPTCHA validation (web only) — show inline error AND toast so it's
    // immediately visible (Apple App Review on iPad reported the button
    // appearing inert because the toast scrolled off-screen).
    if (!isNative && !captchaChecked) {
      toast.error("Conferma di non essere un robot");
      setCaptchaError(true);
      const el = document.getElementById("captcha-row");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setCaptchaError(false);


    if (!email.trim() || !password.trim()) {
      toast.error("Inserisci email e password");
      return;
    }

    if (!isLogin) {
      if (!firstName.trim() || !lastName.trim()) {
        toast.error("Nome e cognome sono obbligatori");
        return;
      }
      // Phone is optional (Apple Guideline 5.1.1(v) compliance)
      if (phone.trim()) {
        const phoneValidation = validatePhone(phone);
        if (!phoneValidation.valid) {
          toast.error(phoneValidation.message || "Numero di telefono non valido");
          return;
        }
      }
    }

    if (password.length < 6) {
      toast.error("La password deve essere di almeno 6 caratteri");
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        recordSessionStart(true);
        localStorage.setItem("eterny_last_email", email.trim());
        toast.success("Accesso effettuato!");
        onSuccess?.();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: getPostAuthRedirectUri(),
            data: {
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              phone: phone.trim(),
            },
          },
        });
        if (error) throw error;
        
        // Update profile with first_name, last_name, phone
        if (data.user) {
          await supabase.from("profiles").update({
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            display_name: `${firstName.trim()} ${lastName.trim()}`,
            phone: phone.trim(),
          }).eq("user_id", data.user.id);
        }
        
        setRegisteredUserName(`${firstName.trim()} ${lastName.trim()}`);
        setShowTermsDialog(true);
        toast.success("Controlla la tua email per confermare la registrazione!");
      }
    } catch (error: any) {
      console.error("Auth error:", error);
      if (error.message.includes("Invalid login")) {
        toast.error("Email o password non corretti");
      } else if (error.message.includes("already registered")) {
        toast.error("Questa email è già registrata");
      } else {
        toast.error(error.message || "Errore durante l'autenticazione");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      toast.error("Inserisci la tua email");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success("Email inviata! Controlla la tua casella di posta per reimpostare la password");
      setIsForgotPassword(false);
    } catch (error: any) {
      console.error("Reset password error:", error);
      toast.error(error.message || "Errore durante l'invio dell'email");
    } finally {
      setLoading(false);
    }
  };

  // Reset socialLoading when auth state changes (OAuth return)
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN') {
        if (session?.user?.email) localStorage.setItem("eterny_last_email", session.user.email);
        recordSessionStart();
        setSocialLoading(null);
        onSuccess?.();
      }
    });
    return () => subscription.unsubscribe();
  }, [onSuccess]);

  // iOS fix: when user returns from OAuth in another tab/Safari, check session
  useEffect(() => {
    const handleVisibility = async () => {
      if (document.visibilityState === 'visible' && socialLoading) {
        // Small delay to let Supabase process any tokens in URL
        await new Promise(r => setTimeout(r, 1000));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          recordSessionStart();
          setSocialLoading(null);
          onSuccess?.();
        } else {
          // User came back without completing auth - reset spinner
          setSocialLoading(null);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [socialLoading, onSuccess]);

  const handleSocialLogin = async (provider: "google" | "apple" | "microsoft") => {
    setSocialLoading(provider);
    if (provider === "apple") {
      const { hasCapacitorAppleSignIn, capacitorAppleSignIn } = await import("@/lib/capacitorAppleSignIn");
      if (hasCapacitorAppleSignIn()) {
        const r = await capacitorAppleSignIn();
        setSocialLoading(null);
        if (r.ok) {
          recordSessionStart(true);
          toast.success("Accesso effettuato!");
          onSuccess?.();
        } else if (r.ok === false && !r.cancelled) {
          console.warn("[AppleNative] Capacitor", r.message);
          toast.error("Accesso con Apple non riuscito. Entra con email e password e riprova più tardi.");
        }
        return;
      }
      const { hasNativeAppleSignIn, nativeAppleSignIn } = await import("@/lib/nativeAppleSignIn");
      if (hasNativeAppleSignIn()) {
        const ok = await nativeAppleSignIn();
        if (ok) {
          recordSessionStart(true);
          setSocialLoading(null);
          toast.success("Accesso effettuato!");
          onSuccess?.();
          return;
        }
        // fallback al flusso web se il foglio nativo non restituisce il token
      }
    }
    try {
      // Always use Lovable managed OAuth for correct credentials
      console.log(`[OAuth] Starting ${provider} login, isNative=${isNative}, isNativeIOS=${isNativeIOS}`);
      
      // Store OAuth pending flag so Index/Login pages can poll after redirect
      localStorage.setItem(OAUTH_PENDING_KEY, Date.now().toString());

      // Use origin only (not /login) to avoid redirect loops on iOS WebView.
      // If a ?redirect=/path is present (e.g. MCP consent), preserve it end-to-end.
      const redirectUri = getPostAuthRedirectUri();

      const { error, redirected } = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: redirectUri,
        ...(provider === "google" ? { extraParams: { prompt: "select_account" } } : {}),
      });

      if (error) throw error;

      if (isNative) {
        // On native, after redirect, poll for session return
        const pollInterval = setInterval(async () => {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            clearInterval(pollInterval);
            recordSessionStart();
            localStorage.removeItem(OAUTH_PENDING_KEY);
            setSocialLoading(null);
            onSuccess?.();
          }
        }, 1500);
        // Safety timeout: stop polling after 120s
        setTimeout(() => {
          clearInterval(pollInterval);
          localStorage.removeItem(OAUTH_PENDING_KEY);
          setSocialLoading((prev) => {
            if (prev) toast.error("L'accesso non è andato a buon fine. Riprova.");
            return null;
          });
        }, 120000);
      } else if (redirected) {
        setTimeout(() => setSocialLoading(null), 15000);
      } else {
        // Not redirected = popup flow completed, clear flag
        localStorage.removeItem(OAUTH_PENDING_KEY);
        setTimeout(() => {
          setSocialLoading((prev) => {
            if (prev) {
              toast.error("L'accesso non è andato a buon fine. Riprova.");
            }
            return null;
          });
        }, 30000);
      }
    } catch (error: any) {
      console.error(`${provider} auth error:`, error);
      localStorage.removeItem(OAUTH_PENDING_KEY);
      const errorMessage = error?.message || error?.error_description || "";
      if (errorMessage.includes("popup") || errorMessage.includes("blocked")) {
        toast.error("Il popup di accesso è stato bloccato. Consenti i popup per questo sito e riprova.");
      } else {
        toast.error(`Errore durante l'accesso con ${provider === "google" ? "Google" : provider === "microsoft" ? "Microsoft" : "Apple"}. Verifica la connessione internet e riprova.`);
      }
      setSocialLoading(null);
    }
  };

  const handleGoogleLogin = async () => {
    setSocialLoading("google");
    try {
      const androidOAuth = await import("@/lib/androidOAuth");
      if (androidOAuth.isAndroidCapacitor()) {
        // Foglio Google nativo: niente rimbalzo in Chrome. Se non disponibile o in
        // errore, si torna al flusso Chrome tab + App Link già collaudato.
        const nativeGoogle = await import("@/lib/nativeGoogleSignIn");
        if (nativeGoogle.hasNativeGoogleSignIn()) {
          const r = await nativeGoogle.nativeGoogleSignIn();
          if (!r.ok) {
            if (r.cancelled) {
              setSocialLoading(null);
              return;
            }
            console.warn("[GoogleNative] fallback al flusso Chrome:", r.message);
          } else {
            recordSessionStart(true);
            setSocialLoading(null);
            toast.success("Accesso effettuato!");
            onSuccess?.();
            return;
          }
        }
        // Chrome tab + App Link: the session comes back into the app, not Chrome.
        await androidOAuth.startAndroidGoogleSignIn();
        setSocialLoading(null);
        return;
      }
      localStorage.setItem(OAUTH_PENDING_KEY, Date.now().toString());
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: getPostAuthRedirectUri(),
        extraParams: { prompt: "select_account" },
      });
      if (result.error) throw result.error;
      // If redirected, browser is leaving the page; otherwise session set.
    } catch (error: any) {
      console.error("Google auth error:", error);
      localStorage.removeItem(OAUTH_PENDING_KEY);
      toast.error("Errore accesso Google");
      setSocialLoading(null);
    }
  };

  // Accesso con Face ID / impronta nativa rimosso: su iOS la biometria è
  // integrata in "Accedi con Apple" e nelle passkey, niente tasto separato.

  const handleBiometricLogin = async () => {
    // Try to use saved email if field is empty
    const biometricEmail = email.trim() || localStorage.getItem("eterny_last_email") || "";
    if (!biometricEmail) {
      toast.error("Inserisci la tua email qui sotto, poi tocca di nuovo \"Accedi con passkey\"");
      const el = document.querySelectorAll<HTMLInputElement>('input[type="email"]')[0] ?? null;
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus();
      return;
    }

    // Populate field if it was empty
    if (!email.trim()) setEmail(biometricEmail);

    setBiometricLoading(true);
    try {
      const actionLink = await authenticateWithBiometric(biometricEmail);
      if (actionLink) {
        // Parse the action link to extract verification parameters
        const url = new URL(actionLink);
        
        // Try token_hash from query params first, then from hash fragment
        let tokenHash = url.searchParams.get("token_hash") || url.searchParams.get("token");
        let type = url.searchParams.get("type") || "magiclink";
        
        // Check hash fragment (Supabase sometimes puts params there)
        if (!tokenHash && url.hash) {
          const hashParams = new URLSearchParams(url.hash.substring(1));
          tokenHash = hashParams.get("token_hash") || hashParams.get("token") || hashParams.get("access_token");
          type = hashParams.get("type") || type;
          
          // If we got access_token + refresh_token directly, set session
          const accessToken = hashParams.get("access_token");
          const refreshToken = hashParams.get("refresh_token");
          if (accessToken && refreshToken) {
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (!error) {
              localStorage.setItem("eterny_last_email", biometricEmail);
              recordSessionStart(true);
              toast.success("Accesso rapido riuscito!");
              onSuccess?.();
              return;
            }
          }
        }
        
        if (tokenHash) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as any,
          });
          
          if (!error) {
            localStorage.setItem("eterny_last_email", biometricEmail);
            recordSessionStart(true);
            toast.success("Accesso rapido riuscito!");
            onSuccess?.();
            return;
          }
          console.warn("verifyOtp failed, trying direct redirect:", error.message);
        }
        
        // Fallback: redirect to the action link directly
        console.log("[Biometric] Falling back to direct redirect:", actionLink);
        window.location.href = actionLink;
      }
    } catch (error: any) {
      console.error("Biometric login error:", error);
      if (error.name === "NotAllowedError") {
        toast.error("Autenticazione rapida annullata");
      } else {
        toast.error(error.message || "Errore nell'accesso rapido");
      }
    } finally {
      setBiometricLoading(false);
    }
  };

  return (
    <>
    <div className={isLanding ? "w-full max-w-md mx-auto" : "w-full max-w-md mx-auto p-6 rounded-2xl bg-card border border-border"}>
      <div className={isLanding ? "text-center mb-3" : "text-center mb-6"}>
        <h2 className={isLanding ? "font-display text-xl font-bold" : "font-display text-2xl font-bold mb-2"}>
          {isForgotPassword 
            ? "Recupera Password" 
            : isLogin 
              ? "Accedi al tuo Gemello" 
              : "Crea il tuo Gemello AGI"}
        </h2>
        {!isLanding && <p className="text-sm text-muted-foreground">
          {isForgotPassword
            ? "Inserisci la tua email per ricevere il link di recupero"
            : isLogin
              ? "Accedi per gestire il tuo gemello digitale"
              : "Abbonati per creare la tua eredità digitale"}
        </p>}
      </div>

      {isForgotPassword ? (
        <div className="space-y-4">
          {/* ... keep existing code (forgot password form) */}
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10 bg-secondary border-border"
              required
            />
          </div>

          <Button
            onClick={handleForgotPassword}
            variant="glow"
            className="w-full"
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <Mail className="h-5 w-5" />
                Invia Link di Recupero
              </>
            )}
          </Button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setIsForgotPassword(false)}
              className="text-sm text-primary hover:underline"
            >
              Torna al login
            </button>
          </div>
        </div>
      ) : (
        <>

      {/* Accesso veloce Apple in primo piano su iPhone/iPad */}
      {(isNativeIOS || isIOS) && (
        <div className={isLanding ? "mb-3" : "mb-6 space-y-2"}>
          <Button
            type="button"
            className={`w-full ${isLanding ? "h-12" : "h-14"} text-base font-semibold bg-foreground text-background hover:bg-foreground/90`}
            onClick={() => handleSocialLogin("apple")}
            disabled={loading || socialLoading !== null}
          >
            {socialLoading === "apple" ? (
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
            ) : (
              <svg className="h-6 w-6 mr-2" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
              </svg>
            )}
            Accedi con Apple
          </Button>
          <p className="text-center text-[11px] text-foreground/80">Entri con l'ID Apple: l'account è quello, Face ID conferma solo che sei tu</p>
        </div>
      )}

      {/* Passkey: metodo di accesso predefinito quando disponibile.
          Web desktop/mobile + native (bridge WebToNative, iOS incluso se esposto). */}
      {isLogin && (passkeyAvailable || nativePasskeyReady) && (
        <div className={isLanding ? "mb-3" : "mb-6 space-y-2"}>
          <Button
            type="button"
            variant="glow"
            className="w-full h-12"
            onClick={handleBiometricLogin}
            disabled={loading || socialLoading !== null || biometricLoading}
          >
            {biometricLoading ? (
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
            ) : (
              <Fingerprint className="h-5 w-5 mr-2" />
            )}
            Accedi con passkey
          </Button>
          <p className="text-center text-[11px] text-foreground/80">
            La chiave del tuo account: usi Face ID, Touch ID o impronta invece della password
          </p>
          {!isLanding && <div className="relative pt-2">
            <div className="absolute inset-0 flex items-center pt-2">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">oppure</span>
            </div>
          </div>}
        </div>
      )}

      {/* Social Login Buttons */}
      <div className={isLanding ? "space-y-3 mb-3" : "space-y-3 mb-6"}>
        {/* Google Login — hidden on any iOS device (Google blocks OAuth in iOS WebViews) */}
        {!hideGoogleSignIn && (
        <Button
          type="button"
          variant="outline"
          className="w-full h-12"
          onClick={() => handleGoogleLogin()}
          disabled={loading || socialLoading !== null}
        >
          {socialLoading === "google" ? (
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
          ) : (
            <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
          )}
          Continua con Google
        </Button>
        )}

        {!(isNativeIOS || isIOS) && <Button
          type="button"
          variant="outline"
          className={isLanding ? "w-full h-12" : "w-full"}
          onClick={() => handleSocialLogin("apple")}
          disabled={loading || socialLoading !== null}
        >
          {socialLoading === "apple" ? (
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
          ) : (
            <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
            </svg>
          )}
          Continua con Apple
        </Button>}

        <Button
          type="button"
          variant="outline"
          className="w-full h-12"
          onClick={() => handleSocialLogin("microsoft")}
          disabled={loading || socialLoading !== null}
        >
          {socialLoading === "microsoft" ? (
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
          ) : (
            <svg className="h-5 w-5 mr-2" viewBox="0 0 23 23" aria-hidden="true">
              <path fill="#F35325" d="M1 1h10v10H1z" />
              <path fill="#81BC06" d="M12 1h10v10H12z" />
              <path fill="#05A6F0" d="M1 12h10v10H1z" />
              <path fill="#FFBA08" d="M12 12h10v10H12z" />
            </svg>
          )}
          Continua con Microsoft
        </Button>
      </div>



      {/* Divider */}
      <div className={`flex items-center gap-2 ${isLanding ? "mb-3" : "mb-6"}`}>
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs font-bold uppercase text-foreground">
          oppure con email
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleAuth} className={isLanding ? "space-y-3" : "space-y-4"}>
        {!isLogin && (
          <>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Nome *"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="pl-10 bg-secondary border-border"
                required
              />
            </div>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Cognome *"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="pl-10 bg-secondary border-border"
                required
              />
            </div>
            <PhoneInput
              value={phone}
              onChange={setPhone}
              placeholder="Cellulare (opzionale, per OTP 2FA)"
              showValidation
            />
          </>
        )}
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="email"
            placeholder="Email"
            aria-label="Email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`pl-10 bg-secondary border-border ${isLanding ? "h-11" : ""}`}
            required
          />
        </div>

        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="password"
            placeholder="Password"
            aria-label="Password"
            autoComplete={isLogin ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`pl-10 bg-secondary border-border ${isLanding ? "h-11" : ""}`}
            minLength={6}
            required
          />
        </div>

        {/* Simple CAPTCHA - Web only */}
        {!isNative && (
          <div
            id="captcha-row"
            className={`flex items-center space-x-3 p-3 rounded-lg border bg-secondary/50 transition-colors ${
              captchaError ? "border-destructive ring-2 ring-destructive/40" : "border-border"
            }`}
          >
            <Checkbox
              id="captcha"
              checked={captchaChecked}
              onCheckedChange={(checked) => {
                const ok = checked === true;
                setCaptchaChecked(ok);
                if (ok) setCaptchaError(false);
              }}
            />
            <label htmlFor="captcha" className="text-sm flex items-center gap-2 cursor-pointer select-none">
              <ShieldCheck className={`h-4 w-4 ${captchaError ? "text-destructive" : "text-primary"}`} />
              {captchaError ? "Spunta questa casella per continuare" : "Non sono un robot"}
            </label>
          </div>
        )}


        <Button
          type="submit"
          variant="glow"
          className={isLanding ? "w-full h-12" : "w-full"}
          disabled={loading || socialLoading !== null}
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : isLogin ? (
            <>
              <LogIn className="h-5 w-5" />
              Accedi
            </>
          ) : (
            <>
              <UserPlus className="h-5 w-5" />
              Abbonati
            </>
          )}
        </Button>

        {isLogin && (
          <div className="text-center">
            <button
              type="button"
              onClick={() => setIsForgotPassword(true)}
              className="text-sm text-muted-foreground hover:text-primary hover:underline"
            >
              Password dimenticata?
            </button>
          </div>
        )}

        {isLogin && !isLanding && (
          <div className="pt-3 border-t border-border/50">
            <Button
              type="button"
              variant="outline"
              className="w-full h-11 text-sm"
              disabled={loading || socialLoading !== null}
              onClick={async () => {
                const reviewerEmail = "all.in.servizi+utente@gmail.com";
                const reviewerPassword = "6u7TjsAKECSj93imix3&";
                setEmail(reviewerEmail);
                setPassword(reviewerPassword);
                setCaptchaChecked(true);
                setCaptchaError(false);
                setLoading(true);
                try {
                  const { error } = await supabase.auth.signInWithPassword({
                    email: reviewerEmail,
                    password: reviewerPassword,
                  });
                  if (error) throw error;
                  recordSessionStart(true);
                  localStorage.setItem("eterny_last_email", reviewerEmail);
                  toast.success("Accesso revisore effettuato");
                  onSuccess?.();
                } catch (err: any) {
                  console.error("[Reviewer login] failed:", err);
                  toast.error(err?.message || "Accesso revisore non riuscito");
                } finally {
                  setLoading(false);
                }
              }}
            >
              <KeyRound className="h-4 w-4 mr-2" />
              Accedi come revisore
            </Button>
            <p className="text-[11px] text-muted-foreground text-center mt-2">
              Solo per review degli store ufficiali — flusso Email + Password
            </p>
          </div>
        )}
      </form>

      <div className={isLanding ? "mt-3 text-center space-y-3" : "mt-6 text-center space-y-3"}>
        <button
          type="button"
          onClick={() => setIsLogin(!isLogin)}
          className="text-sm text-primary hover:underline"
        >
          {isLogin
            ? "Non hai un account? Abbonati"
            : "Hai già un account? Accedi"}
        </button>
        {/* Apple 5.1.1(v): la registrazione è opzionale per gli acquisti IAP */}
        {!isLanding && <p className="text-[11px] text-muted-foreground leading-relaxed max-w-sm mx-auto">
          La registrazione è facoltativa. Puoi acquistare un piano dalla schermata Piani senza creare un account.
          Registrati solo se desideri accedere ai tuoi acquisti e contenuti da più dispositivi.
        </p>}
      </div>

      </>
      )}
    </div>

    <TermsAcceptanceDialog
      open={showTermsDialog}
      onAccept={() => {
        setShowTermsDialog(false);
        onSuccess?.();
      }}
      onDecline={() => {
        setShowTermsDialog(false);
        window.location.href = "/";
      }}
      userName={registeredUserName}
    />
    </>
  );
};

export default AuthForm;
