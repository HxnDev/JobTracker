import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applicationScope, changeJobField, createSheetsClient, filterJobs, getNextJobId, mapRowsToJobs,
} from './src/index.js';

test('global search preserves matching rows from both sheets and respects filters', () => {
  const swiss = [{ rowNumber: 4, company: 'Acme', status: 'Applied' }];
  const abroad = [{ rowNumber: 4, company: 'Acme', status: 'Rejected' }];
  for (const [sheet, jobs, other, more] of [
    ['Switzerland', swiss, 'International', abroad],
    ['International', abroad, 'Switzerland', swiss],
  ]) {
    const scope = applicationScope(sheet, jobs, other, more, true);
    const results = filterJobs(scope, { query: 'acme' });
    assert.deepEqual(results.map((job) => job.sourceSheet), [sheet, other]);
    assert.equal(filterJobs(scope, { query: 'acme', hideRejected: true })[0].sourceSheet, 'Switzerland');
    assert.equal(applicationScope(sheet, jobs, other, more, false), jobs);
    assert.equal(jobs[0].sourceSheet, undefined);
  }
});

test('relative dates include today, exclude future dates and cross years', () => {
  const now = new Date(2027, 0, 2, 14);
  const jobs = ['02.01.2027', '27.12.26', '26.12.26', '03.01.27', ''].map(
    (dateApplied) => ({ dateApplied })
  );
  assert.deepEqual(filterJobs(jobs, { month: 'today' }, now), jobs.slice(0, 1));
  assert.deepEqual(filterJobs(jobs, { month: 'week' }, now), jobs.slice(0, 2));
  assert.deepEqual(filterJobs(jobs, { month: '2026-12' }, now), jobs.slice(1, 3));
});

test('legacy screening survives interview, rejection and reload', () => {
  const row = ['CH-009', '02.01.27', 'Role', 'Co', '', '', '', '', 'Screening'];
  const [job] = mapRowsToJobs([row], [], 4);
  const interview = changeJobField(job, 'status', 'Interview');
  assert.equal(changeJobField(interview, 'rejectionReason', '  ').status, 'Interview');
  const closed = changeJobField(interview, 'rejectionReason', 'Position filled');
  assert.equal(closed.status, 'Rejected');
  assert.deepEqual(closed.stages, ['Screening', 'Interview']);
  row[8] = closed.status;
  row[12] = closed.stages.join(', ');
  const jobs = mapRowsToJobs([row], [], 4);
  assert.equal(filterJobs(jobs, { stage: 'Interview', status: 'Rejected' }).length, 1);
  assert.equal(filterJobs(jobs, { stage: 'Screening', status: 'Applied' }).length, 0);
});

test('read and save use the selected sheet and preserve G and J', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([decodeURIComponent(url), options.body]);
    return { ok: true, json: async () => ({ values: [['INT-016']] }) };
  });
  const client = createSheetsClient({
    spreadsheetId: 'test', sheetName: 'International', getAccessToken: async () => 'test',
  });
  const jobs = await client.fetchJobs();
  assert.equal(getNextJobId(jobs, 'International'), 'INT-017');
  assert.equal(getNextJobId([]), 'CH-001');
  await client.updateJob(changeJobField(jobs[0], 'status', 'Interview'));
  assert.ok(calls.slice(0, 2).every(([url]) => url.includes("'International'!")));
  const { data } = JSON.parse(calls[2][1]);
  assert.deepEqual(data.map((entry) => entry.range), [
    "'International'!A4:F4", "'International'!H4:I4",
    "'International'!K4:M4", "'International'!L3:M3",
  ]);
  assert.equal(data[2].values[0][2], 'Interview');
});
