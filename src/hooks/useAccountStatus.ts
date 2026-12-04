import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { freeTrialTimeLeft } from "@/lib/subscriptionRules";

export type AccountStatus = "active" | "frozen" | "loading";

export const useAccountStatus = (userId: string | undefined) => {
  const [status, setStatus] = useState<AccountStatus>("loading");
  const [daysLeft, setDaysLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!userId) return;

    const check = async () => {
      // Get profile created_at
      const { data: profile } = await supabase
        .from("profiles")
        .select("created_at")
        .eq("user_id", userId)
        .single();

      // Get active subscription
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("plan, is_active, expires_at")
        .eq("user_id", userId)
        .eq("is_active", true)
        .maybeSingle();

      if (!profile) {
        setStatus("active");
        return;
      }

      // Has a paid active subscription → active
      if (sub && sub.plan !== "free") {
        setDaysLeft(null);
        setStatus("active");
        return;
      }

      const trial = freeTrialTimeLeft(profile.created_at, sub?.expires_at ?? null);
      setDaysLeft(trial.daysLeft);
      if (trial.active) {
        setStatus("active");
        return;
      }

      // Recorded free access has ended; never infer a paid activation.
      setStatus("frozen");
    };

    check();
  }, [userId]);

  return { status, daysLeft, isFrozen: status === "frozen" };
};
