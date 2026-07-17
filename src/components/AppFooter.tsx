import { useIsNativeIOS } from "@/hooks/useIsNativeApp";
import ShareMenu from "@/components/ShareMenu";

const AppFooter = () => {
  const isNativeIOS = useIsNativeIOS();
  return (
    <footer className="border-t border-border py-6 mt-8 pb-24">
      <div className="max-w-2xl mx-auto px-4 flex flex-col items-center gap-3 text-sm text-muted-foreground">
        <div className="flex flex-wrap justify-center gap-3">
          <a href="/home" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Home</a>
          <a href="/faq" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">F.A.Q.</a>
          <a href="/backups" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Backup</a>
          <a href="/contact" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Contatti</a>
          <a href="/privacy-eula" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Privacy & EULA</a>
          <a href="/sitemap" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Sitemap</a>
        </div>
        {isNativeIOS ? (
          <span>© 2025–2030 Gemello 3AI</span>
        ) : (
          <span>© 2025–2030 E.T. (<a href="https://evertwin.ai" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors underline">evertwin.ai</a>)</span>
        )}
        <div className="pt-2 flex justify-center w-full">
          <ShareMenu compact />
        </div>
      </div>
    </footer>
  );
};

export default AppFooter;
