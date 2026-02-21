const AppFooter = () => (
  <footer className="border-t border-border py-6 mt-8">
    <div className="max-w-2xl mx-auto px-4 flex flex-col items-center gap-3 text-sm text-muted-foreground">
      <div className="flex flex-wrap justify-center gap-3">
        <a href="/faq" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">F.A.Q.</a>
        <a href="/home" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Home</a>
      </div>
      <span>Chi siamo: Gemello Digitale</span>
      <span>Contatti: <a href="mailto:info@eternytwin.com" className="text-primary hover:text-foreground transition-colors">info@eternytwin.com</a></span>
      <span>© 2026–2030 Gemello Digitale</span>
    </div>
  </footer>
);

export default AppFooter;
