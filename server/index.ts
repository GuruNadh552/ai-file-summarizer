import express, { type ErrorRequestHandler } from 'express';
import multer from 'multer';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { extract } from './extract';
import { analyze } from './analyze';
import type { Doc, Result } from './types';

const db = new DatabaseSync('workbench.db');
db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
const upload = multer({ storage: multer.memoryStorage(), limits: { files: 8, fileSize: 5 * 1024 * 1024, fields: 1, fieldSize: 8000 } });
const app = express();

app.post('/api/analyses', upload.array('files'), async (req, res) => {
  const instruction = String(req.body?.instruction ?? '').trim();
  const files = (req.files ?? []) as Express.Multer.File[];
  if (!instruction || instruction.length > 2000) return void res.status(400).json({ error: 'Enter an instruction of up to 2000 characters' });
  const docs: Doc[] = [], rejected: Result['rejected'] = [];
  for (const f of files) {
    const name = Buffer.from(f.originalname, 'latin1').toString('utf8');
    try { docs.push(await extract(name, f.buffer)); }
    catch (e) { rejected.push({ name, reason: (e as Error).message }); }
  }
  if (docs.length < 2) return void res.status(422).json({ error: 'At least two readable documents are needed', rejected });
  const result: Result = { ...await analyze(docs, instruction), rejected, documents: docs.map(({ id, name }) => ({ id, name })) };
  const { lastInsertRowid } = db.prepare('INSERT INTO analyses (instruction, result) VALUES (?, ?)').run(instruction, JSON.stringify(result));
  const insert = db.prepare('INSERT INTO documents (id, analysis_id, name) VALUES (?, ?, ?)');
  for (const d of docs) insert.run(d.id, lastInsertRowid, d.name);
  res.json(result);
});

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err.message);
  if (err instanceof multer.MulterError) res.status(400).json({ error: `Upload limit: 8 files, 5 MB each (${err.message})` });
  else res.status(500).json({ error: 'Analysis failed. Check the server log and try again.' });
};
app.use(onError);
app.listen(Number(process.env.PORT) || 3001, '127.0.0.1', () => console.log('API ready'));
