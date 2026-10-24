// The catalog's word cap is not a cap on the user's reminders or routine steps.
// Read full content in server-validated chunks rather than truncate it.
import { normalizeTelfyText, TELFY_MAX_WORDS } from '../../supabase/functions/_shared/telfy-catalog';
export function telfySpeechChunks(text: string): string[] {
  const words=normalizeTelfyText(text).split(' ').filter(Boolean);
  const chunks:string[]=[];
  for(let offset=0;offset<words.length;offset+=TELFY_MAX_WORDS)chunks.push(words.slice(offset,offset+TELFY_MAX_WORDS).join(' '));
  const last=chunks.at(-1);
  if(last && last.length<3 && chunks.length>1){
    const index=chunks.length-2;
    const previous=chunks[index].split(' ');
    const word=previous.pop();
    if(word){chunks[index]=previous.join(' ');chunks[index+1]=`${word} ${last}`;}
  }
  return chunks;
}