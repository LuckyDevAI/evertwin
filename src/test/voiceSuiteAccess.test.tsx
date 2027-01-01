import { render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
const mock=vi.hoisted(()=>({ allowed:false, loading:false }));
vi.mock('@/hooks/useCloudVoiceAccess',()=>({useCloudVoiceAccess:()=>mock}));
vi.mock('@/hooks/useLanguage',()=>({useLanguage:()=>({currentLanguage:'it'})}));
vi.mock('@/components/VoiceSamplesUploader',()=>({default:()=> <button>Registra la mia voce</button>}));
vi.mock('@/components/FreeTwinVoicePicker',()=>({default:()=> <p>Scegli una voce gratuita</p>}));
import VoiceSuiteDashboard from '@/components/VoiceSuiteDashboard';
afterEach(cleanup);
describe('Addestrami cohort',()=>{
  it('keeps recording for existing authorized users',()=>{mock.allowed=true;render(<VoiceSuiteDashboard/>);expect(screen.getByRole('button',{name:'Registra la mia voce'})).toBeVisible();});
  it('new users see upcoming cloning and free voices, never recording',()=>{mock.allowed=false;render(<VoiceSuiteDashboard/>);expect(screen.getByRole('heading',{name:'Addestrami · In arrivo'})).toBeVisible();expect(screen.queryByRole('button',{name:'Registra la mia voce'})).not.toBeInTheDocument();expect(screen.getByText('Scegli una voce gratuita')).toBeVisible();});
});