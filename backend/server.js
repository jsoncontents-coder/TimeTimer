require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const admin = require('firebase-admin');
const { validateEvent, WebhookVerificationError } = require('@polar-sh/sdk/webhooks');

admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const fdb = admin.firestore();

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const POLAR_API = process.env.POLAR_SERVER === 'production' ? 'https://api.polar.sh' : 'https://sandbox-api.polar.sh';
const PRODUCTS = { monthly: process.env.POLAR_PRODUCT_MONTHLY, yearly: process.env.POLAR_PRODUCT_YEARLY };

const app = express();
app.set('trust proxy', 1);
app.use(helmet());

async function polar(path, body) {
  const r = await fetch(POLAR_API + path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Polar ${r.status}: ${JSON.stringify(data)}`);
  return data;
}

// ---------- Webhook (raw body, before express.json) ----------
const SUB_EVENTS = [
  'subscription.created', 'subscription.active', 'subscription.updated',
  'subscription.canceled', 'subscription.uncanceled', 'subscription.revoked',
];

app.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  let event;
  try {
    event = validateEvent(req.body, req.headers, process.env.POLAR_WEBHOOK_SECRET);
  } catch (err) {
    return res.sendStatus(err instanceof WebhookVerificationError ? 403 : 400);
  }

  // Ignore a webhook we already handled
  const id = req.headers['webhook-id'];
  if (id) {
    try { await fdb.collection('polarEvents').doc(String(id)).create({ type: event.type, at: new Date() }); }
    catch (e) { return res.sendStatus(202); }
  }

  try {
    if (SUB_EVENTS.includes(event.type)) {
      const d = event.data;
      const uid = (d.metadata && d.metadata.uid) ||
        (d.customer && (d.customer.externalId || d.customer.external_id));
      if (uid) {
        const end = d.currentPeriodEnd || d.current_period_end || null;
        const active = ['active', 'trialing'].includes(d.status) && event.type !== 'subscription.revoked';
        await fdb.collection('plus').doc(String(uid)).set({
          active,
          until: end ? new Date(end).toISOString() : null,
          status: d.status || null,
          interval: d.recurringInterval || d.recurring_interval || null,
          subscriptionId: d.id,
          source: 'polar',
          updatedAt: new Date(),
        }, { merge: true });
      } else {
        console.error('Subscription event without a user id', d.id);
      }
    }
    res.sendStatus(202);
  } catch (err) {
    console.error('Webhook error:', err);
    if (id) await fdb.collection('polarEvents').doc(String(id)).delete().catch(() => {}); // let Polar retry
    res.sendStatus(500);
  }
});

app.use(express.json({ limit: '10kb' }));

// ---------- Only signed-in app users ----------
async function authUser(req, res, next) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!m) return res.status(401).json({ error: 'Sign in first.' });
  try { req.user = await admin.auth().verifyIdToken(m[1]); next(); }
  catch (e) { res.status(401).json({ error: 'Please sign in again.' }); }
}
const limiter = rateLimit({ windowMs: 60_000, max: 10 });

app.post('/checkout', limiter, authUser, async (req, res) => {
  try {
    const productId = PRODUCTS[req.body.plan];
    if (!productId) return res.status(400).json({ error: 'Unknown plan.' });

    const cur = await fdb.collection('plus').doc(req.user.uid).get();
    if (cur.exists && cur.data().active && (!cur.data().until || new Date(cur.data().until) > new Date())) {
      return res.status(409).json({ error: 'You already have Plus.' });
    }

    const checkout = await polar('/v1/checkouts/', {
      products: [productId],
      external_customer_id: req.user.uid,
      customer_email: req.user.email || undefined,
      metadata: { uid: req.user.uid },
      success_url: `${BASE_URL}/thanks`,
    });
    res.json({ url: checkout.url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not start payment. Try again.' });
  }
});

app.post('/portal', limiter, authUser, async (req, res) => {
  try {
    const s = await polar('/v1/customer-sessions/', { external_customer_id: req.user.uid });
    res.json({ url: s.customer_portal_url || s.customerPortalUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not open subscription page.' });
  }
});

app.get('/thanks', (_req, res) => {
  res.type('html').send('<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Payment received</title><body style="font-family:system-ui,sans-serif;text-align:center;padding:48px 20px;color:#1c2421"><h1>Payment received</h1><p>Thank you! Go back to the TimeTimer app. Plus turns on in a moment.</p></body>');
});

app.get('/health', (_req, res) => res.send('ok'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Payments backend on port ${PORT}, Polar: ${POLAR_API}`));
