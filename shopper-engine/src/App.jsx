import { useState, useRef, useEffect } from "react";
import "./App.css";

const PRESETS = {
  browser: {
    label: "Casual browser",
    events: [
      { type: "page_view", value: "homepage", ts: "0:00" },
      { type: "page_view", value: "collections/new-arrivals", ts: "0:42" },
      { type: "product_view", value: "Linen Shirt — Blue", ts: "1:10" },
      { type: "product_view", value: "Cotton Tee — White", ts: "2:03" },
      { type: "page_view", value: "collections/sale", ts: "2:55" },
      { type: "product_view", value: "Chino Shorts — Khaki", ts: "3:30" },
    ],
  },
  comparer: {
    label: "Product comparer",
    events: [
      { type: "product_view", value: "Sony WH-1000XM5", ts: "0:00" },
      { type: "review_read", value: "Sony WH-1000XM5", ts: "0:45" },
      { type: "compare_products", value: "Sony WH-1000XM5 vs Bose QC45", ts: "1:20" },
      { type: "product_view", value: "Bose QC45", ts: "1:55" },
      { type: "review_read", value: "Bose QC45", ts: "2:30" },
      { type: "compare_products", value: "Bose QC45 vs Apple AirPods Max", ts: "3:10" },
      { type: "wishlist_add", value: "Sony WH-1000XM5", ts: "3:50" },
    ],
  },
  discount: {
    label: "Discount seeker",
    events: [
      { type: "search", value: '"discount code"', ts: "0:05" },
      { type: "coupon_search", value: "WELCOME10", ts: "0:30" },
      { type: "add_to_cart", value: "Running Shoes — Black", ts: "1:15" },
      { type: "coupon_applied", value: "SAVE15 (failed)", ts: "1:45" },
      { type: "coupon_search", value: "FLASH20", ts: "2:00" },
      { type: "checkout_start", value: "", ts: "2:30" },
      { type: "coupon_applied", value: "SUMMER20 (success)", ts: "2:50" },
    ],
  },
  abandoner: {
    label: "Cart abandoner",
    events: [
      { type: "product_view", value: "Espresso Machine — Breville", ts: "0:00" },
      { type: "add_to_cart", value: "Espresso Machine — Breville ($349)", ts: "0:50" },
      { type: "checkout_start", value: "", ts: "1:30" },
      { type: "page_view", value: "shipping-info", ts: "2:00" },
      { type: "checkout_abandon", value: "step: payment", ts: "2:45" },
      { type: "page_view", value: "homepage", ts: "3:10" },
      { type: "return_visit", value: "24h later", ts: "next day" },
    ],
  },
  loyal: {
    label: "Loyal customer",
    events: [
      { type: "return_visit", value: "14th session this month", ts: "0:00" },
      { type: "purchase", value: "Order #1041 ($89)", ts: "0:40" },
      { type: "review_read", value: "own past orders", ts: "1:10" },
      { type: "product_view", value: "Subscription — Coffee Beans", ts: "1:50" },
      { type: "purchase", value: "Order #1042 — subscription ($34/mo)", ts: "2:30" },
      { type: "wishlist_add", value: "Limited Edition Mug", ts: "3:00" },
    ],
  },
};

const EVENT_TYPES = [
  "page_view", "product_view", "add_to_cart", "remove_from_cart",
  "search", "coupon_applied", "coupon_search", "checkout_start",
  "checkout_abandon", "purchase", "wishlist_add", "compare_products",
  "review_read", "return_visit",
];

const STATE_META = {
  browser: { label: "Browser", color: "state-browser" },
  comparer: { label: "Comparer", color: "state-comparer" },
  discount_seeker: { label: "Discount seeker", color: "state-discount" },
  cart_abandoner: { label: "Cart abandoner", color: "state-abandoner" },
  loyal: { label: "Loyal customer", color: "state-loyal" },
};

export default function App() {
  const [events, setEvents] = useState([]);
  const [eventType, setEventType] = useState("page_view");
  const [eventValue, setEventValue] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [events]);

  function loadPreset(key) {
    if (!key) return;
    setEvents(PRESETS[key].events.map((e) => ({ ...e })));
    setResult(null);
    setError(null);
  }

  function addEvent() {
    if (!eventType) return;
    const n = events.length;
    const m = Math.floor(n * 0.4);
    const s = Math.floor((n * 24) % 60);
    const ts = `${m}:${s < 10 ? "0" + s : s}`;
    setEvents((prev) => [...prev, { type: eventType, value: eventValue.trim(), ts }]);
    setEventValue("");
  }

  function clearSession() {
    setEvents([]);
    setResult(null);
    setError(null);
  }

  async function classify() {
    if (!events.length) return;
    setLoading(true);
    setResult(null);
    setError(null);

    const eventStr = events
      .map((e) => `[${e.ts}] ${e.type}${e.value ? " → " + e.value : ""}`)
      .join("\n");

    const prompt = `You are an ecommerce personalization engine. Classify the shopper based on their session events.

SESSION EVENTS:
${eventStr}

Shopper states:
- browser: passive, exploring, low intent
- comparer: researching specific products, reading reviews, comparing options
- discount_seeker: searching for coupons, applying promo codes, price-sensitive
- cart_abandoner: added to cart, started checkout, but left before completing
- loyal: repeat buyer, high session frequency, subscription or multiple purchases

Respond ONLY in this exact JSON format (no markdown, no extra text):
{
  "state": "browser|comparer|discount_seeker|cart_abandoner|loyal",
  "confidence": 0.0-1.0,
  "evidence": "2-3 sentences citing specific events as evidence for the classification",
  "nudge": "One concrete, personalized site action or message to show this shopper right now"
}`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 800,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error.message);

      const raw = data.content?.find((b) => b.type === "text")?.text || "{}";
      const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
      setResult(parsed);
    } catch (e) {
      setError(e.message || "Classification failed. Check your API key.");
    } finally {
      setLoading(false);
    }
  }

  const meta = result ? STATE_META[result.state] : null;
  const conf = result ? Math.round(result.confidence * 100) : 0;

  return (
    <div className="app">
      <header>
        <div className="header-inner">
          <h1>Shopper state classifier</h1>
          <p>Real-time ecommerce personalization engine powered by Claude</p>
        </div>
      </header>

      <main>
        <section className="panel">
          <div className="panel-header">
            <h2>Session events</h2>
            <div className="legend">
              {Object.entries(STATE_META).map(([k, v]) => (
                <span key={k} className={`badge ${v.color}`}>{v.label}</span>
              ))}
            </div>
          </div>

          <div className="row">
            <div className="form-group">
              <label>Load preset session</label>
              <select onChange={(e) => loadPreset(e.target.value)} value="">
                <option value="">— choose a session —</option>
                {Object.entries(PRESETS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Current classification</label>
              <div className="state-display">
                {meta ? (
                  <>
                    <span className={`badge ${meta.color}`}>{meta.label}</span>
                    <div className="conf-bar-wrap">
                      <span className="conf-label">Confidence: {conf}%</span>
                      <div className="conf-bar">
                        <div className="conf-fill" style={{ width: `${conf}%` }} />
                      </div>
                    </div>
                  </>
                ) : (
                  <span className="badge badge-empty">Not classified</span>
                )}
              </div>
            </div>
          </div>

          <div className="event-log" ref={logRef}>
            {events.length === 0 ? (
              <div className="log-empty">No events yet — load a preset or add events below.</div>
            ) : (
              events.map((e, i) => (
                <div className="log-line" key={i}>
                  <span className="log-ts">{e.ts}</span>
                  <span className="log-type">{e.type}</span>
                  {e.value && <span className="log-val">{e.value}</span>}
                </div>
              ))
            )}
          </div>

          <div className="add-row">
            <select value={eventType} onChange={(e) => setEventType(e.target.value)}>
              {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input
              type="text"
              value={eventValue}
              onChange={(e) => setEventValue(e.target.value)}
              placeholder='value (e.g. "Nike Air Max", "SAVE20")'
              onKeyDown={(e) => e.key === "Enter" && addEvent()}
            />
            <button onClick={addEvent} className="btn-secondary">Add event</button>
          </div>

          <div className="actions">
            <button
              onClick={classify}
              className="btn-primary"
              disabled={loading || events.length === 0}
            >
              {loading ? "Classifying…" : "Classify session"}
            </button>
            <button onClick={clearSession} className="btn-ghost">Clear</button>
          </div>
        </section>

        {error && (
          <section className="panel panel-error">
            <strong>Error:</strong> {error}
          </section>
        )}

        {result && meta && (
          <section className="panel result-panel">
            <div className="result-header">
              <span className={`badge badge-lg ${meta.color}`}>{meta.label}</span>
              <span className="conf-text">{conf}% confidence</span>
            </div>

            <div className="result-block">
              <h3>Evidence</h3>
              <p>{result.evidence}</p>
            </div>

            <div className="result-block nudge-block">
              <h3>Recommended site action</h3>
              <p>{result.nudge}</p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
