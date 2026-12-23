import fs from 'node:fs';
import path from 'node:path';

const trace = JSON.parse(fs.readFileSync('requirements/trace.json', 'utf8'));

function collectIds(dir) {
  const found = new Set();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      for (const id of collectIds(full)) found.add(id);
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.json')) {
      const text = fs.readFileSync(full, 'utf8');
      for (const m of text.matchAll(/TC-[A-Z]+-\d+/g)) {
        found.add(m[0]);
      }
    }
  }
  return found;
}

const automated = new Set();
for (const dir of ['tests', 'postman']) {
  for (const id of collectIds(dir)) automated.add(id);
}

const byReq = new Map(trace.requirements.map((r) => [r.id, []]));
for (const tcId of automated) {
  for (const reqId of trace.testCases[tcId] ?? []) {
    byReq.get(reqId)?.push(tcId);
  }
}

let covered = 0;
for (const req of trace.requirements) {
  const tests = byReq.get(req.id) ?? [];
  if (tests.length > 0) covered++;
  console.log(`${req.id}  ${tests.length > 0 ? 'covered' : 'NOT COVERED'}  ${tests.join(', ')}`);
}

const pct = Math.round((covered / trace.requirements.length) * 100);
console.log(`\nRequirements coverage: ${covered}/${trace.requirements.length} (${pct}%)`);

if (pct < trace.threshold) {
  console.error(`Coverage ${pct}% is below threshold ${trace.threshold}%`);
  process.exit(1);
}