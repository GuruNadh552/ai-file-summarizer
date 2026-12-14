import test from 'node:test';
import assert from 'node:assert/strict';
import { extract } from '../server/extract';
import { compare, facts, verify } from '../server/analyze';

test('flags a discrepancy and traces it to both sources', async () => {
  const docs = [await extract('a.txt', Buffer.from('Revenue: 100\nAddress: 1 High St')),
    await extract('b.csv', Buffer.from('field,value\nRevenue,120'))];
  const found = compare(docs, docs.flatMap(facts));
  const diff = found.find(f => f.type === 'discrepancy')!;
  assert.deepEqual(diff.evidence.map(e => e.docId), docs.map(d => d.id));
  assert.deepEqual(found.find(f => f.type === 'missing')!.missingFrom, [docs[1].id]);
  assert.equal(verify(docs, found).length, found.length);
  assert.equal(verify(docs, [{ ...diff, evidence: [{ docId: docs[0].id, page: 1, quote: 'Revenue: 999' }] }]).length, 0);
});

test('rejects invalid files', async () => {
  await assert.rejects(extract('x.pdf', Buffer.from('nope')), /valid PDF/);
  await assert.rejects(extract('x.exe', Buffer.from('nope')), /Unsupported/);
});
