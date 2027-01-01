import { describe, it, expect } from 'vitest';
import { checklistFromText,resetChecklist,readingProgress,countdownParts,nextWatering,nextBillDate,weekMonday,personalFeatures,personalHubFeatures,organizerConfig,lastValidPage } from '@/lib/personalOrganizers';
import { matchVoiceFunction } from '@/lib/voiceFunctionMatch';
describe('Personal organizer rules',()=>{
 it('replaces the countdown tile with restaurants while retaining legacy countdown access',()=>{
  expect(personalHubFeatures).toHaveLength(10);
  expect(personalHubFeatures[0]).toBe('restaurants');
  expect(personalHubFeatures).not.toContain('countdown');
  expect(personalFeatures).toContain('countdown');
  expect(organizerConfig.countdown.table).toBe('personal_countdowns');
  expect(organizerConfig.restaurants.table).toBe('personal_restaurants');
 });
 it('counts remaining days, hours, minutes and seconds',()=>expect(countdownParts('2027-01-02T02:03:04Z',Date.parse('2027-01-01T00:00:00Z'))).toEqual({days:1,hours:2,minutes:3,seconds:4}));
 it('never shows negative countdown values',()=>expect(countdownParts('2026-01-01T00:00:00Z',Date.parse('2027-01-01T00:00:00Z'))).toEqual({days:0,hours:0,minutes:0,seconds:0}));
 it('calculates reading progress from pages',()=>expect(readingProgress(30,120)).toBe(25));
 it('handles unknown page totals',()=>expect(readingProgress(0,0)).toBe(0));
 it('keeps existing checklist checks when editing',()=>{const old=[{id:'a',text:'Chiavi',done:true}];expect(checklistFromText(' Chiavi\nDocumenti\nChiavi',old)).toEqual([old[0],expect.objectContaining({text:'Documenti',done:false})]);});
 it('resets checks without deleting items',()=>expect(resetChecklist([{id:'a',text:'Chiavi',done:true}])).toEqual([{id:'a',text:'Chiavi',done:false}]));
 it('calculates the next watering after the selected interval',()=>expect(nextWatering('2026-12-18T10:00:00Z',7)).toBe('2026-12-25T10:00:00.000Z'));
 it('renews a monthly bill at the end of a shorter month',()=>expect(nextBillDate('2027-01-31T12:00:00Z','monthly')).toBe('2027-02-28T12:00:00.000Z'));
 it('renews a yearly bill without overflowing leap day',()=>expect(nextBillDate('2028-02-29T12:00:00Z','yearly')).toBe('2029-02-28T12:00:00.000Z'));
 it('normalizes a menu week to Monday',()=>expect(weekMonday('2026-12-20')).toBe('2026-12-14'));
 it('returns to the previous page when the last row on page two is deleted',()=>expect(lastValidPage(1,20,20)).toBe(0));
 it('opens each new function by its spoken name',()=>{const labels=personalFeatures.map(id=>organizerConfig[id].it);for(const label of labels)expect(matchVoiceFunction('Apri '+label,labels)).toBe(label);});
});
