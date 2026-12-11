CREATE OR REPLACE FUNCTION public.telfy_invalidate_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.attempt <> OLD.attempt OR NEW.due_at <> OLD.due_at OR (NEW.status <> OLD.status AND NEW.status IN ('cancelled','answered','completed','missed')) THEN
  UPDATE public.telfy_push_queue
  SET state = 'cancel_pending', updated_at = now()
  WHERE call_id = NEW.id AND state NOT IN ('cancel_pending','cancelled')
    -- The expiry CTE inserts the callback before AFTER UPDATE triggers run.
    -- Preserve only this missed call's current callback, not previous alerts.
    AND NOT (NEW.status = 'missed' AND NEW.attempt >= 2 AND phase = 'call' AND attempt = NEW.attempt);
 END IF;
 RETURN NEW;
END $$;