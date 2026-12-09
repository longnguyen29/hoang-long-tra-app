import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SPEC, normalizeSpec, specNote, teaVisual, withStyle, TEA_STYLES } from '../lib/custom-tea.js';

test('spec is validated and clamped to the chosen style', () => {
  const spec = normalizeSpec({ ...DEFAULT_SPEC, style: 'green', oxidation: 90, moisture: 12, quantity: 99999 });
  assert.equal(spec.oxidation, 10);
  assert.equal(spec.moisture, 8);
  assert.equal(spec.quantity, 5000);
  for (const bad of [null, [], { ...DEFAULT_SPEC, style: 'x' }, { ...DEFAULT_SPEC, shape: 'cube' }, { ...DEFAULT_SPEC, size: '7g' }, { ...DEFAULT_SPEC, temp: 'hot' }, { ...DEFAULT_SPEC, drying: 'charcoal' }])
    assert.throws(() => normalizeSpec(bad), /invalid_request/);
  assert.equal(normalizeSpec({ ...DEFAULT_SPEC, pack: 'bulk', size: 'whatever' }).size, 'bulk');
});

test('switching style keeps oxidation in range', () => {
  for (const style of TEA_STYLES) {
    const next = withStyle(DEFAULT_SPEC, style.id);
    assert.ok(next.oxidation >= style.oxidation[0] && next.oxidation <= style.oxidation[1], style.id);
  }
});

test('visual darkens with oxidation and warns on high moisture', () => {
  const green = teaVisual(normalizeSpec({ ...DEFAULT_SPEC, style: 'green', oxidation: 2, drying: 'sun', dryHours: 12 }));
  const black = teaVisual(normalizeSpec({ ...DEFAULT_SPEC, style: 'black', oxidation: 100, drying: 'machine', temp: 115, dryHours: 6 }));
  const lightness = c => Number(/oklch\(([\d.]+)%/.exec(c)[1]);
  assert.ok(lightness(green.cup) > lightness(black.cup));
  assert.ok(green.flavour.fresh > black.flavour.fresh);
  assert.equal(teaVisual({ ...DEFAULT_SPEC, moisture: 7.5 }).shelf, 'short');
});

test('CRM note stays under the 700-character enquiry limit', () => {
  const note = specNote(normalizeSpec({ ...DEFAULT_SPEC, scent: 'magnolia', label: true, pack: 'gift', size: '250g' }));
  assert.ok(note.startsWith('[tra-theo-yeu-cau]'));
  assert.match(note, /Ướp: Hoa ngọc lan/);
  assert.ok(note.length < 700, String(note.length));
});

import { estimatePrice, STARTING_PRICE_PER_KG } from '../lib/custom-tea-pricing.js';
import { SCENTS } from '../lib/custom-tea.js';
const price = patch => { const spec = normalizeSpec({ ...DEFAULT_SPEC, ...patch }); return estimatePrice(spec, SCENTS.find(x => x.id === spec.scent)?.ratio || 100); };

test('only green, white and black remain', () => {
  assert.deepEqual(TEA_STYLES.map(s => s.id), ['green', 'white', 'black']);
});

test('no configuration goes below the 150k starting price', () => {
  for (const style of ['green', 'white', 'black']) {
    const p = price({ style, oxidation: TEA_STYLES.find(s => s.id === style).default, tree: 'midland', pluck: 'bud3', season: 'any', shape: 'curl', leafSize: 'dust', drying: 'machine', pack: 'bulk', size: 'bulk', quantity: 2000 });
    assert.ok(p.perKg >= STARTING_PRICE_PER_KG, `${style} ${p.perKg}`);
  }
});

test('small packs cost more per kg, large packs less', () => {
  const at = size => price({ pack: 'kraft', size }).perKg;
  assert.ok(at('50g') > at('100g') && at('100g') > at('250g') && at('250g') > at('500g') && at('500g') > at('1kg'));
});

test('scenting scales with ratio, hours and infusions; lotus 3x lands near the retail anchor', () => {
  const base = { style: 'green', oxidation: 3, scent: 'lotus', ratio: 100, hours: 12, pack: 'kraft', size: '250g', quantity: 5 };
  const three = price({ ...base, infusions: 3 }), seven = price({ ...base, infusions: 7 });
  assert.ok(three.perKg < seven.perKg);
  const mag = n => price({ ...base, scent: 'magnolia', ratio: 30, infusions: n }).perKg;
  assert.ok(mag(1) < mag(3));
  assert.ok(three.perKg > 12e6 && three.perKg < 18e6, String(three.perKg)); // retail 3-times lotus ≈ 15M/kg
  assert.ok(price({ ...base, infusions: 3, ratio: 150 }).perKg > three.perKg);
  assert.ok(price({ ...base, infusions: 3, hours: 24 }).perKg > three.perKg);
  assert.match(specNote(normalizeSpec({ ...DEFAULT_SPEC, ...base, infusions: 3 }), '/dat-tra-rieng', three), /Sen Tây Hồ 100% hoa\/trà, 12h\/lần, 3 lần.*Giá tham khảo/);
});

test('owner rules: lotus from 1.5M; only machine (temp + time) or sun (time) drying; sun costs more', () => {
  const lotusLow = price({ style: 'green', oxidation: 3, tree: 'midland', scent: 'lotus', ratio: 10, hours: 4, infusions: 1, pack: 'kraft', size: '250g' });
  assert.ok(lotusLow.perKg >= 1500000 && lotusLow.perKg < 1600000, String(lotusLow.perKg));
  assert.ok(price({ drying: 'sun', dryHours: 12 }).lines.tea > price({ drying: 'machine', temp: 90, dryHours: 3 }).lines.tea);
  for (const d of ['charcoal', 'pan', 'wood', 'hotair']) assert.throws(() => normalizeSpec({ ...DEFAULT_SPEC, drying: d }), /invalid_request/, d);
  assert.equal(normalizeSpec({ ...DEFAULT_SPEC, drying: 'sun', dryHours: 24 }).temp, null);
  assert.equal(normalizeSpec({ ...DEFAULT_SPEC, drying: 'machine', temp: 200, dryHours: 20 }).temp, 120);
  assert.equal(normalizeSpec({ ...DEFAULT_SPEC, drying: 'machine', temp: 90, dryHours: 20 }).dryHours, 8);
  assert.ok(teaVisual({ ...DEFAULT_SPEC, temp: 120, dryHours: 6 }).flavour.roasted > teaVisual({ ...DEFAULT_SPEC, temp: 60, dryHours: 1 }).flavour.roasted);
});

test('owner rules: jasmine/lotus at least 3 infusions; jasmine 850k for small orders, cheaper from 500 kg', () => {
  assert.equal(normalizeSpec({ ...DEFAULT_SPEC, scent: 'jasmine', infusions: 1 }).infusions, 3);
  assert.equal(normalizeSpec({ ...DEFAULT_SPEC, scent: 'lotus', infusions: 2 }).infusions, 3);
  assert.equal(normalizeSpec({ ...DEFAULT_SPEC, scent: 'magnolia', infusions: 1 }).infusions, 1);
  const jas = quantity => price({ style: 'green', oxidation: 3, tree: 'midland', grade: 'standard', season: 'any', scent: 'jasmine', ratio: 60, infusions: 3, pack: 'bulk', size: 'bulk', quantity });
  assert.equal(jas(100).perKg - jas(100).lines.packaging, 850000);
  assert.ok(jas(500).perKg < jas(100).perKg && jas(1000).perKg < jas(500).perKg && jas(2000).perKg < jas(1000).perKg);
});

test('owner rules: spring and better leaf cost more; volume discount starts at 500 kg', () => {
  assert.ok(price({ season: 'spring' }).lines.tea > price({ season: 'summer' }).lines.tea);
  assert.ok(price({ grade: 'premium' }).lines.tea > price({ grade: 'grade1' }).lines.tea && price({ grade: 'grade1' }).lines.tea > price({ grade: 'standard' }).lines.tea);
  assert.ok(price({ pluck: 'bud' }).lines.tea > price({ pluck: 'bud1' }).lines.tea && price({ pluck: 'bud1' }).lines.tea > price({ pluck: 'bud2' }).lines.tea);
  assert.equal(price({ quantity: 499 }).lines.discountRate, 0);
  assert.ok(price({ quantity: 500 }).lines.discountRate > 0);
});

test('owner rule: magnolia tea starts at 250k/kg', () => {
  const p = price({ style: 'green', oxidation: 3, tree: 'midland', grade: 'standard', season: 'any', drying: 'machine', scent: 'magnolia', ratio: 10, infusions: 1, pack: 'bulk', size: 'bulk', quantity: 100 });
  assert.equal(p.perKg - p.lines.packaging, 250000);
});

test('owner rules: pyramid bags +25k/kg, dust bags +20k/kg; smaller leaf cheaper, larger dearer', () => {
  assert.equal(price({ pack: 'pyramid', size: '100g' }).lines.packaging, 25000);
  assert.equal(price({ pack: 'dustbag', size: '100g' }).lines.packaging, 20000);
  const tea = leafSize => price({ leafSize }).lines.tea;
  assert.ok(tea('large') > tea('medium') && tea('medium') > tea('small') && tea('small') > tea('broken') && tea('broken') > tea('dust'));
  assert.throws(() => normalizeSpec({ ...DEFAULT_SPEC, pack: 'teabag' }), /invalid_request/);
  assert.throws(() => normalizeSpec({ ...DEFAULT_SPEC, shape: 'fannings' }), /invalid_request/);
});
