const AppFooter = () => (
  <footer className="border-t border-border py-6 mt-8">
    <div className="max-w-2xl mx-auto px-4 flex flex-col items-center gap-3 text-sm text-muted-foreground">
      <div className="flex flex-wrap justify-center gap-3">
        <a href="/faq" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">F.A.Q.</a>
        <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Sitemap</a>
        <a href="/home" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Home</a>
      </div>
      <span>© 2025–2030 E.T. (Eterny Twin)</span>
    </div>
  </footer>
);

export default AppFooter;
