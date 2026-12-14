import { ChevronDown } from "lucide-react";
import { APP_NAME, APP_VERSION } from "@/lib/appVersion";

interface Props { open: boolean; onToggle: () => void; controls: string }

/** Always-visible footer bar: app name, version and a collapse arrow. */
const FooterToggle = ({ open, onToggle, controls }: Props) => (
  <button
    type="button"
    onClick={onToggle}
    aria-expanded={open}
    aria-controls={controls}
    className="mx-auto flex items-center gap-2 rounded-lg px-4 py-2 font-display text-base font-semibold text-foreground hover:bg-secondary/50 transition-colors"
  >
    <span>{APP_NAME} ({APP_VERSION})</span>
    <ChevronDown className={`h-5 w-5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
  </button>
);

export default FooterToggle;
