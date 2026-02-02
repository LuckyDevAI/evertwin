import { Dumbbell, TrendingUp, Activity, Calendar } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

const SportManager = () => {
  const { t } = useLanguage();

  return (
    <div className="space-y-4">
      <div className="text-center py-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
          <Dumbbell className="h-8 w-8 text-primary" />
        </div>
        <h3 className="text-lg font-semibold mb-2">{t('sport.title')}</h3>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          {t('sport.description')}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-secondary/30 border border-border">
          <div className="flex items-center gap-3 mb-2">
            <Activity className="h-5 w-5 text-primary" />
            <span className="font-medium">{t('sport.performance')}</span>
          </div>
          <p className="text-sm text-muted-foreground">{t('sport.performance.desc')}</p>
        </div>
        
        <div className="p-4 rounded-xl bg-secondary/30 border border-border">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <span className="font-medium">{t('sport.prevention')}</span>
          </div>
          <p className="text-sm text-muted-foreground">{t('sport.prevention.desc')}</p>
        </div>

        <div className="p-4 rounded-xl bg-secondary/30 border border-border">
          <div className="flex items-center gap-3 mb-2">
            <Calendar className="h-5 w-5 text-primary" />
            <span className="font-medium">{t('sport.training')}</span>
          </div>
          <p className="text-sm text-muted-foreground">{t('sport.training.desc')}</p>
        </div>
      </div>

      <div className="text-xs text-muted-foreground text-center pt-4 border-t border-border">
        {t('sport.coming-soon')}
      </div>
    </div>
  );
};

export default SportManager;
