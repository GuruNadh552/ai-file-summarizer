import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Finding, Result } from '../server/types';
import './style.css';

const titles: Record<Finding['type'], string> = { summary: 'Summary', discrepancy: 'Discrepancies', missing: 'Missing information', fact: 'Extracted facts' };

function App() {
  const [files, setFiles] = useState<File[]>([]);
  const [instruction, setInstruction] = useState('Identify inconsistencies and missing information across all documents.');
  const [result, setResult] = useState<Result>();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const name = (id: string) => result?.documents.find(d => d.id === id)?.name ?? id;

  async function run() {
    setBusy(true); setStatus(''); setResult(undefined);
    const body = new FormData();
    body.append('instruction', instruction);
    files.forEach(f => body.append('files', f));
    try {
      const res = await fetch('/api/analyses', { method: 'POST', body });
      const json = await res.json();
      if (!res.ok) throw new Error([json.error, ...(json.rejected ?? []).map((r: { name: string; reason: string }) => `${r.name}: ${r.reason}`)].join('. '));
      setResult(json);
    } catch (e) { setStatus((e as Error).message); }
    setBusy(false);
  }

  const asText = (r: Result) => r.findings.map(f => [`[${f.type}, ${f.origin}] ${f.field}: ${f.detail}`,
    ...f.evidence.map(e => `  ${name(e.docId)} p${e.page}: ${e.quote}`),
    ...f.missingFrom.map(id => `  Missing from ${name(id)}`)].join('\n')).join('\n');

  return <main>
    <h1>Document workbench</h1>
    <label>Documents (PDF, TXT or CSV, at least two)
      <input type="file" multiple accept=".pdf,.txt,.csv" onChange={e => setFiles([...e.target.files ?? []])} /></label>
    <label>What should we check?
      <textarea rows={3} maxLength={2000} value={instruction} onChange={e => setInstruction(e.target.value)} /></label>
    <button disabled={busy || files.length < 2 || !instruction.trim()} onClick={run}>{busy ? 'Analysing…' : 'Analyse documents'}</button>
    <p role="status">{status}</p>
    {result && <section>
      <button onClick={() => navigator.clipboard.writeText(asText(result)).then(() => setStatus('Copied'), () => setStatus('Copy failed'))}>Copy results</button>
      {result.warnings.map(w => <p key={w}>{w}</p>)}
      {result.rejected.map(r => <p key={r.name} className="bad">Skipped {r.name}: {r.reason}</p>)}
      {(Object.keys(titles) as Finding['type'][]).map(type => {
        const list = result.findings.filter(f => f.type === type);
        return list.length > 0 && <div key={type}><h2>{titles[type]} ({list.length})</h2>
          {list.map((f, i) => <article key={i}>
            <h3>{f.field}</h3><p>{f.detail} <small>{f.origin === 'ai' ? 'Interpretation' : 'Extracted from source'}</small></p>
            <ul>{f.evidence.map((e, j) => <li key={j}><mark>{e.quote}</mark> <cite>{name(e.docId)}, page {e.page}</cite></li>)}</ul>
            {f.missingFrom.length > 0 && <p className="bad">Missing from {f.missingFrom.map(name).join(', ')}</p>}
          </article>)}</div>;
      })}
    </section>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App />);
