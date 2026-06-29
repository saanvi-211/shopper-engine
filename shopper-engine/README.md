# Shopper State Classifier

**Helium Build Assignment — Option C: Ecommerce Personalization Rules Engine**

A real-time LLM-powered tool that classifies shoppers into behavioral states from their session event stream and generates personalized site actions — powered by Claude claude-sonnet-4-6.

---

## What it does

The engine ingests a sequence of user session events and produces:

- **State classification** — one of: `browser`, `comparer`, `discount_seeker`, `cart_abandoner`, `loyal`
- **Confidence score** — Claude's own estimate of how strongly the evidence maps to that state
- **Evidence explanation** — grounded reasoning citing specific events from the session
- **Recommended nudge** — a concrete, personalized site action or message to show this shopper right now

---

## Shopper states

| State | Signals |
|-------|---------|
| **Browser** | Passive page views, low product depth, no cart interaction |
| **Comparer** | Multiple product views, review reads, explicit compare events |
| **Discount seeker** | Coupon searches, failed promos, price-driven cart adds |
| **Cart abandoner** | Added to cart + checkout start + abandon before purchase |
| **Loyal customer** | Repeat purchases, high session frequency, subscriptions |

---

## Architecture

```
User session events (manual or preset)
         │
         ▼
  Event log (in-memory state, React)
         │
         ▼
  "Classify" triggers Anthropic /v1/messages
         │
  Structured prompt → Claude claude-sonnet-4-6
         │
  JSON response: { state, confidence, evidence, nudge }
         │
         ▼
  UI renders classification + reasoning + recommended action
```

**Why LLM over rules?**  
A traditional rules engine would require exhaustive `if/else` logic for every edge case — what if a cart abandoner also searched for a coupon? What if a loyal customer is comparing new products? Claude handles fuzzy, overlapping signals naturally and can explain its reasoning in plain language, which is exactly what a CRO or merchandising team needs to act on.

---

## How the model is used

The classifier sends the full event stream as a structured prompt to `claude-sonnet-4-6`. The prompt:

1. Lists the 5 possible states with their defining characteristics
2. Provides the raw timestamped event log
3. Asks Claude to return a strict JSON object with `state`, `confidence`, `evidence`, and `nudge`
4. Enforces JSON-only output (no preamble, no markdown fences) for reliable parsing

Claude's response is parsed directly — no regex, just `JSON.parse` after stripping any accidental fences.

---

## Running locally

### Prerequisites
- Node.js 18+
- An Anthropic API key from [console.anthropic.com](https://console.anthropic.com)

### Setup

```bash
git clone https://github.com/saanvi-211/shopper-engine
cd shopper-engine
npm install
```

### Environment

Create a `.env` file in the project root:

```env
VITE_ANTHROPIC_API_KEY=sk-ant-...
```

> **Note:** The API key is used client-side via Vite's proxy. This is intentional for a demo/assignment context. For production, move classification to a backend API route.

### Run

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Usage

1. **Load a preset** — pick from 5 curated sessions (browser, comparer, discount seeker, cart abandoner, loyal customer)
2. **Or build manually** — select an event type, add an optional value, hit "Add event"
3. **Click "Classify session"** — Claude analyzes the event log and returns the classification
4. **Iterate** — add more events and re-classify to see the state update in real time

---

## Design decisions

**Preset sessions** were designed to be realistic but clearly differentiated — each one is a plausible but unambiguous signal set. Real sessions would be noisier; the LLM handles that gracefully.

**Confidence score** is Claude's own epistemic estimate, not a computed value. It tends to be lower when signals are mixed (e.g., a comparer who also added to cart), which is exactly the behavior you'd want surfaced to a merchandising team.

**Nudge specificity** — the prompt explicitly asks for "one concrete, personalized site action," not a generic recommendation. A loyal customer gets a referral prompt; a cart abandoner gets a recovery email copy; a discount seeker gets the most honest available offer.

---

## File structure

```
shopper-engine/
├── src/
│   ├── App.jsx        # Main component — event log, classifier, results
│   └── App.css        # Dark terminal aesthetic
├── index.html
├── vite.config.js
├── package.json
└── README.md
```

---

## Trade-offs & what I'd do with more time

- **Backend proxy** — move the Anthropic API call to an Express/Next.js API route to keep the key server-side
- **Session persistence** — save sessions to localStorage so you can reload and compare across runs
- **Multi-session comparison** — classify 3 sessions at once and show a side-by-side state breakdown
- **Streaming** — stream Claude's reasoning token-by-token so the reasoning field appears progressively
- **Real event ingestion** — hook into a Segment or Snowplow event stream for live classification

---

*Built by Saanvi Sarraf — saanvisarraf10@gmail.com*
