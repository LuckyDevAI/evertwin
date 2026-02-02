import { Activity, Cpu, Database, Wifi } from "lucide-react";

const DigitalTwinVisual = () => {
  return (
    <div className="relative w-full aspect-square max-w-lg mx-auto">
      {/* Outer Ring */}
      <div className="absolute inset-0 rounded-full border border-border/50 animate-spin-slow" />
      
      {/* Middle Ring */}
      <div className="absolute inset-8 rounded-full border border-primary/30" style={{ animationDirection: 'reverse' }}>
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-primary glow-primary" />
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-accent glow-accent" />
      </div>

      {/* Inner Ring */}
      <div className="absolute inset-16 rounded-full border border-accent/30 animate-spin-slow" />

      {/* Center Core */}
      <div className="absolute inset-24 rounded-full bg-gradient-primary glow-primary flex items-center justify-center">
        <div className="text-primary-foreground font-display text-xl font-bold">Gemello</div>
      </div>

      {/* Floating Elements */}
      <div className="absolute top-4 right-8 animate-float">
        <div className="p-3 rounded-xl bg-card border border-border backdrop-blur-sm">
          <Cpu className="h-6 w-6 text-primary" />
        </div>
      </div>

      <div className="absolute bottom-12 left-4 animate-float-delayed">
        <div className="p-3 rounded-xl bg-card border border-border backdrop-blur-sm">
          <Database className="h-6 w-6 text-accent" />
        </div>
      </div>

      <div className="absolute top-1/3 -left-4 animate-float">
        <div className="p-3 rounded-xl bg-card border border-border backdrop-blur-sm">
          <Wifi className="h-6 w-6 text-primary" />
        </div>
      </div>

      <div className="absolute bottom-1/3 -right-4 animate-float-delayed">
        <div className="p-3 rounded-xl bg-card border border-border backdrop-blur-sm">
          <Activity className="h-6 w-6 text-accent" />
        </div>
      </div>

      {/* Data Lines */}
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 400">
        <defs>
          <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(180 100% 50% / 0)" />
            <stop offset="50%" stopColor="hsl(180 100% 50% / 0.5)" />
            <stop offset="100%" stopColor="hsl(180 100% 50% / 0)" />
          </linearGradient>
        </defs>
        <path
          d="M 50 200 Q 150 100, 200 200 T 350 200"
          fill="none"
          stroke="url(#lineGradient)"
          strokeWidth="2"
          strokeDasharray="10 5"
          className="animate-pulse"
        />
        <path
          d="M 200 50 Q 100 150, 200 200 T 200 350"
          fill="none"
          stroke="url(#lineGradient)"
          strokeWidth="2"
          strokeDasharray="10 5"
          className="animate-pulse"
          style={{ animationDelay: '0.5s' }}
        />
      </svg>
    </div>
  );
};

export default DigitalTwinVisual;
