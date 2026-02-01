import { LucideIcon } from "lucide-react";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  accentColor?: "primary" | "accent";
}

const FeatureCard = ({ icon: Icon, title, description, accentColor = "primary" }: FeatureCardProps) => {
  const glowClass = accentColor === "primary" ? "group-hover:shadow-primary/20" : "group-hover:shadow-accent/20";
  const iconBgClass = accentColor === "primary" ? "bg-primary/10 text-primary" : "bg-accent/10 text-accent";

  return (
    <div className={`group relative p-6 rounded-2xl bg-card border border-border hover:border-${accentColor}/50 transition-all duration-300 hover:shadow-xl ${glowClass}`}>
      {/* Glow effect on hover */}
      <div className={`absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-${accentColor}/5 to-transparent`} />
      
      <div className="relative z-10">
        <div className={`inline-flex p-3 rounded-xl ${iconBgClass} mb-4`}>
          <Icon className="h-6 w-6" />
        </div>
        
        <h3 className="font-display text-xl font-semibold mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
      </div>
    </div>
  );
};

export default FeatureCard;
