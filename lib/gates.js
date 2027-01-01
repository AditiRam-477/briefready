// The four gates. This file is the heart of BriefReady: the model never decides
// a label, these functions do. Each one is small enough to read in a minute.

const SLOTS = [
  { id: 'project',        label: 'What is being built',      risk: 'high',   question: 'What exactly are we building, in one sentence?' },
  { id: 'deliverables',   label: 'Deliverables',             risk: 'high',   question: 'What are the deliverables you expect, listed one by one?' },
  { id: 'pages',          label: 'Size and page count',      risk: 'high',   question: 'How many pages or screens are you expecting?' },
  { id: 'content_owner',  label: 'Who supplies the content', risk: 'high',   question: 'Who is supplying the text and the photographs?' },
  { id: 'design',         label: 'Design direction',         risk: 'medium', question: 'What does the look you have in mind reference, if anything?' },
  { id: 'deadline',       label: 'Deadline',                 risk: 'high',   question: 'What date does this need to be live?' },
  { id: 'budget',         label: 'Budget',                   risk: 'medium', question: 'What budget range are you working to?' },
  { id: 'audience',       label: 'Audience',                 risk: 'low',    question: 'Who is this for, and what should they do when they land on it?' },
  { id: 'acceptance',     label: 'What counts as done',      risk: 'high',   question: 'How will you decide the result is acceptable?' },
  { id: 'integrations',   label: 'Integrations',             risk: 'low',    question: 'Does it need to connect to anything, like a form, payments or a CRM?' }
];

// Normalise the way a human would: case, curly quotes, extra spaces.
function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(s) {
  return norm(s).split(/[^a-z0-9]+/).filter((t) => t.length >= 3 || /^\d+$/.test(t));
}

// Gate 1: the quote must actually exist in the request.
function spanOk(quote, request) {
  if (!quote) return false;
  return norm(request).includes(norm(quote));
}

// Gate 2: the value must be recoverable from the quote itself.
function derivableOk(value, quote) {
  if (!value) return false;
  const q = norm(quote);
  const t = tokens(value);
  if (t.length === 0) return false;
  return t.every((tok) => q.includes(tok));
}

// Gates 3 and 4 are structural: a slot with no quote is missing, and the
// schema has no field that can express an action.
function labelFor(raw, request) {
  if (!raw || !raw.quote) return 'missing';
  if (!spanOk(raw.quote, request)) return 'unclear';
  if (!derivableOk(raw.value, raw.quote)) return 'unclear';
  return 'confirmed';
}

function buildBrief(extracted, request, modelError) {
  const byId = new Map((extracted || []).map((s) => [s.id, s]));

  const slots = SLOTS.map((s) => {
    const raw = byId.get(s.id) || { quote: '', value: '' };
    const status = modelError ? 'missing' : labelFor(raw, request);
    return {
      id: s.id,
      label: s.label,
      risk: s.risk,
      status,
      quote: raw.quote || '',
      value: raw.value || '',
      question: status === 'confirmed' ? '' : s.question
    };
  });

  const counts = slots.reduce((acc, s) => {
    acc[s.status] = (acc[s.status] || 0) + 1;
    return acc;
  }, {});

  return {
    slots,
    counts: {
      confirmed: counts.confirmed || 0,
      unclear: counts.unclear || 0,
      missing: counts.missing || 0
    },
    highRiskOpen: slots.filter((s) => s.status !== 'confirmed' && s.risk === 'high').length,
    modelError: modelError || null
  };
}

module.exports = { SLOTS, norm, tokens, spanOk, derivableOk, labelFor, buildBrief };
