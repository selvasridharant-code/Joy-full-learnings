export interface RareWord {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  tamilMeaning: string;
  example: string;
  etymology: string;
  isSent: boolean;
  sentDate: string | null;
}

export type RareWordSeed = Omit<RareWord, 'id' | 'isSent' | 'sentDate'>;
