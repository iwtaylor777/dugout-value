export type GlossaryEntry = {
  title: string;
  definition: string;
};

export declare const GLOSSARY: Record<string, GlossaryEntry>;
export declare function getGlossaryEntry(term: string): GlossaryEntry | null;
