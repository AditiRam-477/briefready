const test = require('node:test');
const assert = require('node:assert');
const { spanOk, derivableOk, labelFor, buildBrief } = require('../lib/gates.js');

const REQUEST = "Hi, we need a website for our bakery. Something modern and clean. We want people to be able to order cakes for pickup, and we'd like it up before the festival season. Budget is flexible, let's discuss.";

test('span gate accepts a real quote', () => {
  assert.equal(spanOk('a website for our bakery', REQUEST), true);
});

test('span gate rejects a paraphrase', () => {
  assert.equal(spanOk('they want a bakery website', REQUEST), false);
});

test('derivability gate accepts a value supported by the quote', () => {
  assert.equal(derivabilityOkCheck(), true);
});

function derivabilityOkCheck() {
  return derivableOk('website', 'we need a website for our bakery');
}

test('derivability gate rejects a value the quote does not support', () => {
  assert.equal(derivableOk('ecommerce store', 'we need a website for our bakery'), false);
});

test('a missing quote is missing, not a guess', () => {
  assert.equal(labelFor({ quote: '', value: 'five pages' }, REQUEST), 'missing');
});

test('a paraphrased quote is unclear', () => {
  assert.equal(labelFor({ quote: 'they want it quickly', value: 'quickly' }, REQUEST), 'unclear');
});

test('a value the quote cannot support is unclear', () => {
  assert.equal(labelFor({ quote: "Budget is flexible, let's discuss.", value: '5000 rupees' }, REQUEST), 'unclear');
});

test('a real quote with a supported value is confirmed', () => {
  assert.equal(labelFor({ quote: 'we need a website for our bakery', value: 'website' }, REQUEST), 'confirmed');
});

test('the brief counts labels and flags high-risk gaps', () => {
  const brief = buildBrief([
    { id: 'project', quote: 'we need a website for our bakery', value: 'website' },
    { id: 'deadline', quote: 'up before the festival season', value: 'before the festival season' }
  ], REQUEST);

  assert.equal(brief.counts.confirmed, 2);
  assert.equal(brief.counts.missing, 8);
  assert.ok(brief.highRiskOpen >= 1);
  const pages = brief.slots.find((s) => s.id === 'pages');
  assert.equal(pages.status, 'missing');
  assert.ok(pages.question.length > 0);
});

test('a model failure still returns a usable brief, with no invented lines', () => {
  const brief = buildBrief([], REQUEST, 'model error 429');
  assert.equal(brief.counts.confirmed, 0);
  assert.equal(brief.counts.missing, 10);
  assert.equal(brief.modelError, 'model error 429');
});
