// POST /api/extract
// Body: { request: "the client's request, copied exactly" }
// Returns: the brief, with every slot labelled by the gates in lib/gates.js
//
// The model is asked for quotes and values only. It never returns a label.

const { SLOTS, buildBrief } = require('../lib/gates.js');

const PROMPT = `You extract requirements from a client's project request.

You must NEVER invent anything and NEVER decide whether something is confirmed.
For each slot below, return:
- "quote": the exact words copied from the request that speak to this slot. Copy them character for character. If the request says nothing about the slot, return an empty string.
- "value": a short normalised value that is entirely supported by that quote. If the quote does not support a value, return an empty string.

Rules:
- Never paraphrase the quote. Copy it.
- Never add a fact the request does not state.
- Never guess a number, a date or a name.
- If the request is vague about a slot, quote the vague words and leave "value" empty.

Slots:
${SLOTS.map((s) => `- ${s.id}: ${s.label}`).join('\n')}

Return JSON only, in this shape:
{"slots":[{"id":"...","quote":"...","value":"..."}]}`;

const SCHEMA = {
  type: 'object',
  properties: {
    slots: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          quote: { type: 'string' },
          value: { type: 'string' }
        },
        required: ['id', 'quote', 'value'],
        additionalProperties: false
      }
    }
  },
  required: ['slots'],
  additionalProperties: false
};

async function callModel(requestText) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY is not set on the server');

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
      temperature: 0,
      messages: [
        { role: 'system', content: PROMPT },
        { role: 'user', content: requestText }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'brief_slots', strict: true, schema: SCHEMA }
      }
    })
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`model error ${res.status}: ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!content) throw new Error('the model returned no content');

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    throw new Error('the model did not return valid JSON');
  }
  return Array.isArray(parsed.slots) ? parsed.slots : [];
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST' });
    return;
  }

  let requestText = '';
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    requestText = String(body.request || '').slice(0, 6000);
  } catch (e) {
    res.status(400).json({ error: 'Could not read the request body' });
    return;
  }

  if (requestText.trim().length < 20) {
    res.status(400).json({ error: 'Paste a longer request, at least a couple of sentences.' });
    return;
  }

  let extracted = [];
  let modelError = null;
  try {
    extracted = await callModel(requestText);
  } catch (e) {
    modelError = e.message;
  }

  res.status(200).json(buildBrief(extracted, requestText, modelError));
};
