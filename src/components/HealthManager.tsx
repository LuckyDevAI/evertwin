import { useState } from "react";
import { Heart, FileText, Activity, Shield } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import HealthSectionGate from "./HealthSectionGate";
import HealthDataManager from "./HealthDataManager";

const HealthManager = () => {
  const { t } = useLanguage();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [encryptionData, setEncryptionData] = useState<{
    password: string;
    salt: string;
    sessionToken: string;
  } | null>(null);

  const handleUnlock = (password: string, salt: string, sessionToken: string) => {
    setEncryptionData({ password, salt, sessionToken });
    setIsUnlocked(true);
  };

  if (!isUnlocked) {
    return <HealthSectionGate onUnlock={handleUnlock} />;
  }

  return (
    <HealthDataManager 
      password={encryptionData!.password}
      salt={encryptionData!.salt}
      sessionToken={encryptionData!.sessionToken}
    />
  );
};

export default HealthManager;
