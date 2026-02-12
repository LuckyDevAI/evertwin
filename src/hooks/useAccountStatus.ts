import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { differenceInDays } from "date-fns";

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

      const daysSinceRegistration = differenceInDays(new Date(), new Date(profile.created_at));

      // Has a paid active subscription → active
      if (sub && sub.plan !== "free") {
        setStatus("active");
        return;
      }

      // Within 10-day trial → active
      if (daysSinceRegistration <= 10) {
        setDaysLeft(10 - daysSinceRegistration);
        setStatus("active");
        return;
      }

      // Free / no sub and > 10 days → frozen
      setStatus("frozen");
    };

    check();
  }, [userId]);

  return { status, daysLeft, isFrozen: status === "frozen" };
};
