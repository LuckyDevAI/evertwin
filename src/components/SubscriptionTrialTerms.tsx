import { useLanguage } from "@/hooks/useLanguage";
import { FREE_TRIAL_DAYS } from "@/lib/subscriptionRules";
import { useIsNativeIOS, useIsNativeAndroid } from "@/hooks/useIsNativeApp";

/** Never promise a billing trial that has not been confirmed by the store. */
export default function SubscriptionTrialTerms({ lifetime = false }: { lifetime?: boolean }) {
  const { currentLanguage } = useLanguage();
  const italian = currentLanguage === "it";
  const ios = useIsNativeIOS();
  const android = useIsNativeAndroid();
  const cancellation = ios
    ? italian ? "Su Apple annulla almeno 24 ore prima della scadenza." : "On Apple, cancel at least 24 hours before expiry."
    : android
      ? italian ? "Su Google Play annulla prima della fine della prova." : "On Google Play, cancel before the trial ends."
      : italian ? "Annulla dallo store che gestisce il tuo abbonamento, entro il termine indicato." : "Cancel through the store managing your subscription by its stated deadline.";
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      {lifetime
        ? italian
          ? `Prova l’app per ${FREE_TRIAL_DAYS} giorni FREE con 1 GB. Il piano LifeTime richiede un acquisto separato, senza rinnovo né addebito automatico alla fine della prova.`
          : `Try the app for ${FREE_TRIAL_DAYS} FREE days with 1 GB. LifeTime requires a separate purchase, with no renewal or automatic charge at the end of the trial.`
        : italian
          ? `Inizia con ${FREE_TRIAL_DAYS} giorni FREE. La prova iniziale dell’account include 1 GB e non comporta addebiti. Per il piano scelto, la prova gratuita e la sua durata devono essere confermate dallo store prima dell’acquisto e dipendono dall’idoneità dell’account. Se lo store conferma la prova, il piano a pagamento parte alla sua scadenza, salvo disdetta; altrimenti l’addebito è immediato. ${cancellation}`
          : `Start with ${FREE_TRIAL_DAYS} FREE days. The initial account trial includes 1 GB and carries no charge. The selected plan’s free trial and duration must be confirmed by the store before purchase and depend on account eligibility. If a trial is confirmed, the paid plan starts when it ends unless cancelled; otherwise payment is immediate. ${cancellation}`}
    </p>
  );
}