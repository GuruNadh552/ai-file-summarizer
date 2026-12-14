export type Doc = { id: string; name: string; pages: string[] };
export type Evidence = { docId: string; page: number; quote: string };
export type Finding = {
  type: 'fact' | 'discrepancy' | 'missing' | 'summary';
  origin: 'extracted' | 'ai';
  field: string; detail: string; evidence: Evidence[]; missingFrom: string[];
};
export type Result = { provider: string; documents: { id: string; name: string }[];
  rejected: { name: string; reason: string }[]; findings: Finding[]; warnings: string[] };
