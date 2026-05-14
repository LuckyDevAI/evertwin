import { useNavigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, HardDrive } from "lucide-react";
import AppFooter from "@/components/AppFooter";
import SEOHead from "@/components/SEOHead";

const StorageQuotaDisplay = lazy(() => import("@/components/StorageQuotaDisplay"));
const EncryptedExport = lazy(() => import("@/components/EncryptedExport"));
const EncryptedImport = lazy(() => import("@/components/EncryptedImport"));
const BackupSuggestionBanner = lazy(() => import("@/components/BackupSuggestionBanner"));

const Backups = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Storage e Backup"
        description="Gestisci lo spazio cloud e crea backup crittografati .gdtwin dei tuoi dati personali."
        path="/backups"
        noindex
      />
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <HardDrive className="h-6 w-6 text-primary" />
              Storage & Backup
            </h1>
            <p className="text-sm text-muted-foreground">Gestisci lo spazio e i backup dei tuoi dati</p>
          </div>
        </div>

        <Suspense fallback={<div className="animate-pulse h-32 bg-muted rounded-lg" />}>
          <BackupSuggestionBanner onNavigateToBackup={() => {}} />
        </Suspense>

        <Suspense fallback={<div className="animate-pulse h-32 bg-muted rounded-lg" />}>
          <div className="space-y-6">
            <StorageQuotaDisplay />
            <EncryptedExport />
            <EncryptedImport />
          </div>
        </Suspense>
      </div>
      <AppFooter />
    </div>
  );
};

export default Backups;
