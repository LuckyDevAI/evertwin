import { describe, expect, it } from 'vitest';
import { validReminderSpeech } from '../../supabase/functions/_shared/telfy-speech-text';

describe('Telfy — lettura completa delle battute', () => {
  it.each([10, 20, 30, 190])('legge %i parole anche oltre 1000 caratteri', words => {
    expect(validReminderSpeech(Array(words).fill('precipitevolissimevolmente').join(' '), 'telfy')).toBe(true);
  });
  it('rifiuta 191 parole senza troncamento', () => {
    expect(validReminderSpeech(Array(191).fill('parola').join(' '), 'telfy')).toBe(false);
  });
  it('preserva il limite degli altri messaggi vocali', () => {
    expect(validReminderSpeech('a'.repeat(1000), undefined)).toBe(true);
    expect(validReminderSpeech('a'.repeat(1001), undefined)).toBe(false);
  });
  it('rifiuta testo vuoto e contesti sconosciuti', () => {
    expect(validReminderSpeech('   ', 'telfy')).toBe(false);
    expect(validReminderSpeech('Testo valido', 'altro')).toBe(false);
  });
});