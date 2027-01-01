import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCompanyDesk, deadlineOptions, deskHeadline, mergePapers, monthClose, paperState, PAPER_TEMPLATES, MONTH_CHECKS, SETUP_STEPS, setupProgress } from './company-desk.js';

const today = '2027-01-02';
const allPapers = PAPER_TEMPLATES.map(item => ({ id: item.seed_key, seed_key: item.seed_key, title: item.title, status: 'have' }));
const closed = MONTH_CHECKS.map(item => ({ scope: 'month:2026-12', key: item.key, status: 'done' }));

test('calm needs checked papers and armed deadlines, not just an empty list', () => {
  assert.equal(buildCompanyDesk({ today }).verdict, 'unsure');
  assert.equal(buildCompanyDesk({ today, papers: allPapers, checks: closed, obligations: [{ active: true, category: 'tax', deadline_confirmed: false }] }).verdict, 'unsure');
  const calm = buildCompanyDesk({ today, papers: allPapers, checks: closed });
  assert.equal(calm.verdict, 'calm');
  assert.equal(deskHeadline(calm), 'Giấy tờ công ty đang ổn');
});

test('deadline suggestions use the next statutory date', () => {
  assert.deepEqual(deadlineOptions('tax', today).map(item => item.first_due_on), ['2027-01-31', '2027-01-20']);
  assert.equal(deadlineOptions('tax', '2027-01-21')[1].first_due_on, '2027-02-20');
  assert.equal(deadlineOptions('tax', '2026-12-25')[1].first_due_on, '2027-01-20');
  assert.equal(deadlineOptions('annual', today)[0].first_due_on, '2027-03-31');
  assert.equal(deadlineOptions('annual', '2027-04-01')[0].first_due_on, '2028-03-31');
  assert.equal(deadlineOptions('insurance', '2027-02-03')[0].first_due_on, '2027-02-28');
  assert.deepEqual(deadlineOptions('license', today), []);
});

test('papers expire, warn inside their lead time, and keep custom rows', () => {
  assert.equal(paperState({ status: 'have', expires_on: '2027-01-01' }, today), 'expired');
  assert.equal(paperState({ status: 'have', expires_on: '2027-01-02' }, today), 'expiring');
  assert.equal(paperState({ status: 'have', expires_on: '2027-06-01', lead_days: 30 }, today), 'have');
  assert.equal(paperState({ status: 'na', expires_on: '2020-01-01' }, today), 'na');
  assert.equal(mergePapers([{ id: 'x', title: 'Giấy riêng', status: 'have' }]).length, PAPER_TEMPLATES.length + 1);
});

test('obligations split by urgency and overdue sorts first', () => {
  const plan = (id, event_on, status = 'pending') => ({ id, kind: 'obligation', title: id, event_on, status });
  const desk = buildCompanyDesk({ today, papers: allPapers, checks: closed, plans: [plan('b', '2027-01-10'), plan('a', '2026-12-30'), plan('c', '2027-01-31'), plan('d', '2027-06-30'), plan('e', '2027-01-03', 'done')] });
  assert.deepEqual(desk.now.map(item => item.title), ['a', 'b']);
  assert.deepEqual(desk.soon.map(item => item.title), ['c']);
  assert.equal(desk.now[0].detail, 'Quá hạn 3 ngày');
});

test('month close counts facts: unsorted expenses cannot be ticked away', () => {
  const expenses = [{ status: 'unsorted', incurred_on: '2026-12-21' }, { status: 'unsorted', incurred_on: '2026-11-04' }];
  const close = monthClose({ month: '2026-12', checks: closed, expenses });
  assert.equal(close.done, close.total - 1);
  assert.equal(close.items[0].detail, '1 khoản chưa phân loại');
  assert.equal(buildCompanyDesk({ today: '2027-01-11', papers: allPapers, expenses }).now[0].id, 'month');
  assert.equal(buildCompanyDesk({ today, papers: allPapers, expenses }).soon[0].id, 'month');
});

test('setup keeps order and skips steps marked not needed', () => {
  assert.equal(new Set(SETUP_STEPS.map(step => step.key)).size, SETUP_STEPS.length);
  const progress = setupProgress([{ scope: 'setup', key: 'path', status: 'done' }, { scope: 'setup', key: 'owners', status: 'na' }]);
  assert.equal(progress.next.key, 'capital');
  assert.equal(progress.done, 2);
});
