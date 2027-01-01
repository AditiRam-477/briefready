# BriefReady

A brief that cites every line.

Paste a client's project request exactly as it arrived. BriefReady returns a brief where every line is either **quoted from the client's own words** or **asked back as a question**. It never invents a requirement.

Built for BuildWithBold 2026, entered solo by Aditi Ram S.

## How it works

1. The request is sent to a model with a fixed set of slots (what is being built, deliverables, size, who supplies content, design, deadline, budget, audience, acceptance, integrations).
2. The model is instructed to return, for each slot, only a **quote** copied from the request and a **value** supported by that quote. It is explicitly forbidden from returning a label or guessing.
3. Four gates decide every label in plain JavaScript, in `api/extract.js`:
   - **Span gate.** The quote must actually appear in the request. If the model paraphrased, the line is not trusted.
   - **Derivability gate.** Every token in the value must be recoverable from the quote.
   - **Coverage gate.** A slot with no quote is `missing` by construction, not by the model's opinion.
   - **No-action schema.** The schema has no field that can express an action, so the system cannot commit the user to anything.
4. `confirmed` requires the span and derivability gates to pass. So there is no confirmed line without a quote behind it.
5. Questions are generated from fixed templates per slot, not written by the model, so the questions cannot introduce facts either.

## Run it locally

```bash
npm i -g vercel
cp .env.example .env
# put your key in .env
vercel dev
```

Then open http://localhost:3000

## Deploy

1. Push this repository to GitHub (public).
2. Import it at vercel.com.
3. Add an environment variable `GROQ_API_KEY` with your Groq key.
4. Deploy. The static page is served from the repo root and `api/extract.js` becomes `/api/extract`.

## Privacy

Requests are sent to the model provider to be read and are not stored by this app. There is no database, no account and no logging of request text.

## Disclosure

This project was built with AI assistance. The first working version of the code was written with an AI assistant, and then read, run and changed by the entrant. The architecture, the four gates and the schema were specified in the Round 1 proposal, which was also drafted with AI assistance. No third-party code was copied in. Everything in this repository can be read and explained line by line by the entrant.
