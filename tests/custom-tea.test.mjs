import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SPEC, normalizeSpec, specNote, teaVisual, withStyle, TEA_STYLES } from '../lib/custom-tea.js';

test('spec is validated and clamped to the chosen style', () => {
  const spec = normalizeSpec({ ...DEFAULT_SPEC, style: 'green', oxidation: 90, moisture: 12, quantity: 99999 });
  assert.equal(spec.oxidation, 10);
  assert.equal(spec.moisture, 8);
  assert.equal(spec.quantity, 5000);
  for (const bad of [null, [], { ...DEFAULT_SPEC, style: 'x' }, { ...DEFAULT_SPEC, shape: 'cube' }, { ...DEFAULT_SPEC, size: '7g' }, { ...DEFAULT_SPEC, roast: 'hot' }])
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
  const green = teaVisual(normalizeSpec({ ...DEFAULT_SPEC, style: 'green', oxidation: 2, roast: 0 }));
  const black = teaVisual(normalizeSpec({ ...DEFAULT_SPEC, style: 'black', oxidation: 100, roast: 60 }));
  const lightness = c => Number(/oklch\(([\d.]+)%/.exec(c)[1]);
  assert.ok(lightness(green.cup) > lightness(black.cup));
  assert.ok(green.flavour.fresh > black.flavour.fresh);
  assert.equal(teaVisual({ ...DEFAULT_SPEC, moisture: 7.5 }).shelf, 'short');
});

test('CRM note stays under the 700-character enquiry limit', () => {
  const note = specNote(normalizeSpec({ ...DEFAULT_SPEC, scent: 'magnolia', label: true, pack: 'gift', size: '250g' }));
  assert.ok(note.startsWith('[tra-theo-yeu-cau]'));
  assert.match(note, /Ướp ngọc lan/);
  assert.ok(note.length < 700, String(note.length));
});
