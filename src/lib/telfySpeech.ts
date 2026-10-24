// The catalog's word cap is not a cap on the user's reminders or routine steps.
// Read full content in server-validated chunks rather than truncate it.
export function telfySpeechChunks(text: string): string[] {
  const words=text.trim().split(/\s+/).filter(Boolean);
  const chunks:string[]=[];
  for(let offset=0;offset<words.length;offset+=190)chunks.push(words.slice(offset,offset+190).join(' '));
  return chunks;
}