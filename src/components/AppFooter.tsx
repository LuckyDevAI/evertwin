import { useIsNativeIOS } from "@/hooks/useIsNativeApp";
import ShareMenu from "@/components/ShareMenu";

const AppFooter = () => {
  const isNativeIOS = useIsNativeIOS();
  return (
    <footer className="border-t border-border py-6 mt-8 pb-24">
      <div className="max-w-2xl mx-auto px-4 flex flex-col items-center gap-3 text-sm text-muted-foreground">
        <div className="flex flex-wrap justify-center gap-3">
          <a href="/" className="px-4 py-1.5 rounded-full border-2 border-primary bg-secondary/50 hover:text-foreground transition-colors">Home</a>
          <a href="/faq" className="px-4 py-1.5 rounded-full border-2 border-primary bg-secondary/50 hover:text-foreground transition-colors">F.A.Q.</a>
          <a href="/sitemap" className="px-4 py-1.5 rounded-full border-2 border-primary bg-secondary/50 hover:text-foreground transition-colors">Sitemap</a>
          <ShareMenu compact variant="pill" />

        </div>
        {isNativeIOS ? (
          <span>© 2026 Gemello AGI — All Right Reserved.</span>
        ) : (
          <span>© 2026 E.T. (<a href="https://evertwin.ai" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors underline">evertwin.ai</a>) — All Right Reserved.</span>
        )}
      </div>
    </footer>
  );
};

export default AppFooter;
