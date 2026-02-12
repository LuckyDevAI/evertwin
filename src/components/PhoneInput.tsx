import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const COUNTRIES = [
  { code: "IT", prefix: "+39", flag: "🇮🇹", name: "Italia", minLen: 9, maxLen: 10 },
  { code: "US", prefix: "+1", flag: "🇺🇸", name: "Stati Uniti", minLen: 10, maxLen: 10 },
  { code: "GB", prefix: "+44", flag: "🇬🇧", name: "Regno Unito", minLen: 10, maxLen: 10 },
  { code: "DE", prefix: "+49", flag: "🇩🇪", name: "Germania", minLen: 10, maxLen: 11 },
  { code: "FR", prefix: "+33", flag: "🇫🇷", name: "Francia", minLen: 9, maxLen: 9 },
  { code: "ES", prefix: "+34", flag: "🇪🇸", name: "Spagna", minLen: 9, maxLen: 9 },
  { code: "PT", prefix: "+351", flag: "🇵🇹", name: "Portogallo", minLen: 9, maxLen: 9 },
  { code: "CH", prefix: "+41", flag: "🇨🇭", name: "Svizzera", minLen: 9, maxLen: 9 },
  { code: "AT", prefix: "+43", flag: "🇦🇹", name: "Austria", minLen: 10, maxLen: 11 },
  { code: "BE", prefix: "+32", flag: "🇧🇪", name: "Belgio", minLen: 9, maxLen: 9 },
  { code: "NL", prefix: "+31", flag: "🇳🇱", name: "Paesi Bassi", minLen: 9, maxLen: 9 },
  { code: "SE", prefix: "+46", flag: "🇸🇪", name: "Svezia", minLen: 9, maxLen: 10 },
  { code: "NO", prefix: "+47", flag: "🇳🇴", name: "Norvegia", minLen: 8, maxLen: 8 },
  { code: "DK", prefix: "+45", flag: "🇩🇰", name: "Danimarca", minLen: 8, maxLen: 8 },
  { code: "FI", prefix: "+358", flag: "🇫🇮", name: "Finlandia", minLen: 9, maxLen: 10 },
  { code: "PL", prefix: "+48", flag: "🇵🇱", name: "Polonia", minLen: 9, maxLen: 9 },
  { code: "RO", prefix: "+40", flag: "🇷🇴", name: "Romania", minLen: 9, maxLen: 9 },
  { code: "GR", prefix: "+30", flag: "🇬🇷", name: "Grecia", minLen: 10, maxLen: 10 },
  { code: "HR", prefix: "+385", flag: "🇭🇷", name: "Croazia", minLen: 8, maxLen: 9 },
  { code: "CZ", prefix: "+420", flag: "🇨🇿", name: "Rep. Ceca", minLen: 9, maxLen: 9 },
  { code: "HU", prefix: "+36", flag: "🇭🇺", name: "Ungheria", minLen: 9, maxLen: 9 },
  { code: "IE", prefix: "+353", flag: "🇮🇪", name: "Irlanda", minLen: 9, maxLen: 9 },
  { code: "AL", prefix: "+355", flag: "🇦🇱", name: "Albania", minLen: 9, maxLen: 9 },
  { code: "RS", prefix: "+381", flag: "🇷🇸", name: "Serbia", minLen: 8, maxLen: 9 },
  { code: "BG", prefix: "+359", flag: "🇧🇬", name: "Bulgaria", minLen: 8, maxLen: 9 },
  { code: "SK", prefix: "+421", flag: "🇸🇰", name: "Slovacchia", minLen: 9, maxLen: 9 },
  { code: "SI", prefix: "+386", flag: "🇸🇮", name: "Slovenia", minLen: 8, maxLen: 8 },
  { code: "LT", prefix: "+370", flag: "🇱🇹", name: "Lituania", minLen: 8, maxLen: 8 },
  { code: "LV", prefix: "+371", flag: "🇱🇻", name: "Lettonia", minLen: 8, maxLen: 8 },
  { code: "EE", prefix: "+372", flag: "🇪🇪", name: "Estonia", minLen: 7, maxLen: 8 },
  { code: "MT", prefix: "+356", flag: "🇲🇹", name: "Malta", minLen: 8, maxLen: 8 },
  { code: "CY", prefix: "+357", flag: "🇨🇾", name: "Cipro", minLen: 8, maxLen: 8 },
  { code: "LU", prefix: "+352", flag: "🇱🇺", name: "Lussemburgo", minLen: 8, maxLen: 9 },
  { code: "BR", prefix: "+55", flag: "🇧🇷", name: "Brasile", minLen: 10, maxLen: 11 },
  { code: "AR", prefix: "+54", flag: "🇦🇷", name: "Argentina", minLen: 10, maxLen: 10 },
  { code: "MX", prefix: "+52", flag: "🇲🇽", name: "Messico", minLen: 10, maxLen: 10 },
  { code: "CA", prefix: "+1", flag: "🇨🇦", name: "Canada", minLen: 10, maxLen: 10 },
  { code: "AU", prefix: "+61", flag: "🇦🇺", name: "Australia", minLen: 9, maxLen: 9 },
  { code: "JP", prefix: "+81", flag: "🇯🇵", name: "Giappone", minLen: 10, maxLen: 10 },
  { code: "CN", prefix: "+86", flag: "🇨🇳", name: "Cina", minLen: 11, maxLen: 11 },
  { code: "IN", prefix: "+91", flag: "🇮🇳", name: "India", minLen: 10, maxLen: 10 },
  { code: "KR", prefix: "+82", flag: "🇰🇷", name: "Corea del Sud", minLen: 10, maxLen: 11 },
  { code: "RU", prefix: "+7", flag: "🇷🇺", name: "Russia", minLen: 10, maxLen: 10 },
  { code: "TR", prefix: "+90", flag: "🇹🇷", name: "Turchia", minLen: 10, maxLen: 10 },
  { code: "ZA", prefix: "+27", flag: "🇿🇦", name: "Sudafrica", minLen: 9, maxLen: 9 },
  { code: "EG", prefix: "+20", flag: "🇪🇬", name: "Egitto", minLen: 10, maxLen: 10 },
  { code: "NG", prefix: "+234", flag: "🇳🇬", name: "Nigeria", minLen: 10, maxLen: 10 },
  { code: "AE", prefix: "+971", flag: "🇦🇪", name: "Emirati Arabi", minLen: 9, maxLen: 9 },
  { code: "SA", prefix: "+966", flag: "🇸🇦", name: "Arabia Saudita", minLen: 9, maxLen: 9 },
  { code: "IL", prefix: "+972", flag: "🇮🇱", name: "Israele", minLen: 9, maxLen: 9 },
];

export const validatePhone = (phone: string): { valid: boolean; message?: string } => {
  if (!phone) return { valid: false, message: "Numero di telefono obbligatorio" };
  const detected = detectCountry(phone);
  const num = extractNumber(phone, detected.prefix);
  if (!num) return { valid: false, message: "Inserisci il numero di telefono" };
  if (num.length < detected.minLen) return { valid: false, message: `Troppo corto per ${detected.name} (min ${detected.minLen} cifre)` };
  if (num.length > detected.maxLen) return { valid: false, message: `Troppo lungo per ${detected.name} (max ${detected.maxLen} cifre)` };
  return { valid: true };
};

// Detect country from existing phone value
const detectCountry = (phone: string) => {
  if (!phone) return COUNTRIES[0]; // Default Italy
  const cleaned = phone.replace(/\s/g, "");
  // Sort by prefix length desc to match longest first
  const sorted = [...COUNTRIES].sort((a, b) => b.prefix.length - a.prefix.length);
  for (const c of sorted) {
    if (cleaned.startsWith(c.prefix)) return c;
  }
  return COUNTRIES[0];
};

// Extract number without prefix
const extractNumber = (phone: string, prefix: string) => {
  if (!phone) return "";
  const cleaned = phone.replace(/\s/g, "");
  if (cleaned.startsWith(prefix)) return cleaned.slice(prefix.length);
  // If starts with +, remove whatever prefix
  if (cleaned.startsWith("+")) {
    const match = cleaned.match(/^\+\d{1,4}/);
    if (match) return cleaned.slice(match[0].length);
  }
  return cleaned;
};

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  showValidation?: boolean;
}

const PhoneInput = ({ value, onChange, placeholder = "Numero di telefono", className, required, showValidation = false }: PhoneInputProps) => {
  const [selectedCountry, setSelectedCountry] = useState(() => detectCountry(value));
  const [localNumber, setLocalNumber] = useState(() => extractNumber(value, detectCountry(value).prefix));
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Sync external value changes
  useEffect(() => {
    const detected = detectCountry(value);
    setSelectedCountry(detected);
    setLocalNumber(extractNumber(value, detected.prefix));
  }, [value]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Focus search when dropdown opens
  useEffect(() => {
    if (dropdownOpen) searchRef.current?.focus();
  }, [dropdownOpen]);

  const handleNumberChange = (num: string) => {
    const cleaned = num.replace(/[^\d]/g, "");
    setLocalNumber(cleaned);
    onChange(cleaned ? `${selectedCountry.prefix}${cleaned}` : "");
  };

  const handleSelectCountry = (country: typeof COUNTRIES[0]) => {
    setSelectedCountry(country);
    setDropdownOpen(false);
    setSearch("");
    onChange(localNumber ? `${country.prefix}${localNumber}` : "");
  };

  const filtered = search
    ? COUNTRIES.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.prefix.includes(search) ||
          c.code.toLowerCase().includes(search.toLowerCase())
      )
    : COUNTRIES;

  const validation = showValidation && localNumber ? validatePhone(`${selectedCountry.prefix}${localNumber}`) : null;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="relative flex items-stretch">
        {/* Country selector */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="h-full px-2.5 flex items-center gap-1.5 rounded-l-md border border-r-0 border-border bg-secondary hover:bg-secondary/80 transition-colors text-sm min-w-[90px]"
          >
            <span className="text-lg leading-none">{selectedCountry.flag}</span>
            <span className="text-xs text-muted-foreground font-mono">{selectedCountry.prefix}</span>
            <span className="text-[10px] text-muted-foreground">▾</span>
          </button>

          {dropdownOpen && (
            <div className="absolute top-full left-0 mt-1 w-64 max-h-60 overflow-y-auto rounded-lg border border-border bg-popover shadow-lg z-50">
              <div className="sticky top-0 bg-popover p-2 border-b border-border">
                <input
                  ref={searchRef}
                  type="text"
                  placeholder="Cerca paese..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full px-2 py-1.5 text-sm rounded-md border border-border bg-secondary outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              {filtered.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => handleSelectCountry(c)}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-secondary/80 transition-colors text-left",
                    c.code === selectedCountry.code && "bg-primary/10"
                  )}
                >
                  <span className="text-lg leading-none">{c.flag}</span>
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-xs text-muted-foreground font-mono">{c.prefix}</span>
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="p-3 text-sm text-muted-foreground text-center">Nessun paese trovato</p>
              )}
            </div>
          )}
        </div>

        {/* Phone number input */}
        <Input
          type="tel"
          placeholder={placeholder}
          value={localNumber}
          onChange={(e) => handleNumberChange(e.target.value)}
          className={cn(
            "rounded-l-none border-l-0 bg-secondary border-border flex-1",
            validation && !validation.valid && "border-destructive focus-visible:ring-destructive"
          )}
          required={required}
        />
      </div>
      {validation && !validation.valid && (
        <p className="text-xs text-destructive pl-1">{validation.message}</p>
      )}
      {validation && validation.valid && localNumber && (
        <p className="text-xs text-emerald-600 dark:text-emerald-400 pl-1">✓ Formato valido per {selectedCountry.name}</p>
      )}
    </div>
  );
};

export default PhoneInput;
