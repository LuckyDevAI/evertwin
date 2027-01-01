import { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CookingPot, Film, Heart, CreditCard, MapPin, TreePine, Library, Dumbbell, UtensilsCrossed, CalendarCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { personalFeatures, personalHubFeatures, type PersonalFeature } from '@/lib/personalOrganizers';
import personale from '@/assets/icons3d/personale.png.asset.json';

const PersonalOrganizer = lazy(() => import('./PersonalOrganizer'));
const icons = [CookingPot, Film, Heart, CreditCard, MapPin, TreePine, Library, Dumbbell, UtensilsCrossed, CalendarCheck];

export default function PersonalHub({ userId }: { userId: string }) {
  const { t, currentLanguage } = useLanguage();
  const [params, setParams] = useSearchParams();
  const selected = params.get('personalTool');
  const feature = personalFeatures.includes(selected as PersonalFeature) ? selected as PersonalFeature : null;
  const select = (value: string | null) => setParams(previous => {
    const next = new URLSearchParams(previous);
    ['personalPage', 'personalSearch', 'personalWeek', 'personalMonth'].forEach(key => next.delete(key));
    if (value) next.set('personalTool', value); else next.delete('personalTool');
    return next;
  });
  return <section className="space-y-4">
    {feature ? <>
      <Button variant="outline" onClick={() => select(null)}>{currentLanguage === 'it' ? 'Torna a Personale' : 'Back to Personal'}</Button>
      <Suspense fallback={<p role="status">{currentLanguage === 'it' ? 'Caricamento…' : 'Loading…'}</p>}>
        <PersonalOrganizer key={`${userId}:${feature}`} feature={feature} userId={userId} />
      </Suspense>
    </> : <>
      <div className="flex items-center gap-3"><img src={personale.url} alt="" className="h-16 w-16 rounded-xl object-contain" /><h2 className="text-xl font-bold">{t('tab.personal')}</h2></div>
      <div className="grid grid-cols-2 gap-3">
        {personalHubFeatures.map((id, index) => { const Icon = icons[index]; return <Button key={id} variant="outline" onClick={() => select(id)} className="h-auto min-h-32 min-w-0 flex-col justify-center gap-3 whitespace-normal rounded-xl p-3 text-center"><span className="personal-tool-icon" aria-hidden="true"><Icon className="h-8 w-8" strokeWidth={2} /></span><span className="w-full min-w-0 break-words">{t(`personal.${id}`)}</span></Button>; })}
      </div>
    </>}
  </section>;
}