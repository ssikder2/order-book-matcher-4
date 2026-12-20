// sampleData.js
// Made-up starting book for the made-up ticker ACME, plus a scripted session.
// Prices are in cents. Orders get IDs O1 to O20 in the order listed below.

const TRADERS = ['T1', 'T2', 'T3', 'T4', 'T5'];

const STARTING_ORDERS = [
  // Bids: buyers, best (highest) price first
  { trader: 'T1', side: 'buy', priceCents: 9995, quantity: 200 }, // O1
  { trader: 'T2', side: 'buy', priceCents: 9995, quantity: 100 }, // O2
  { trader: 'T3', side: 'buy', priceCents: 9990, quantity: 300 }, // O3
  { trader: 'T4', side: 'buy', priceCents: 9990, quantity: 150 }, // O4
  { trader: 'T5', side: 'buy', priceCents: 9985, quantity: 400 }, // O5
  { trader: 'T1', side: 'buy', priceCents: 9980, quantity: 250 }, // O6
  { trader: 'T2', side: 'buy', priceCents: 9975, quantity: 500 }, // O7
  { trader: 'T3', side: 'buy', priceCents: 9970, quantity: 200 }, // O8
  { trader: 'T4', side: 'buy', priceCents: 9960, quantity: 300 }, // O9
  { trader: 'T5', side: 'buy', priceCents: 9950, quantity: 600 }, // O10
  // Asks: sellers, best (lowest) price first
  { trader: 'T2', side: 'sell', priceCents: 10005, quantity: 150 }, // O11
  { trader: 'T3', side: 'sell', priceCents: 10005, quantity: 200 }, // O12
  { trader: 'T4', side: 'sell', priceCents: 10010, quantity: 250 }, // O13
  { trader: 'T5', side: 'sell', priceCents: 10010, quantity: 100 }, // O14
  { trader: 'T1', side: 'sell', priceCents: 10015, quantity: 300 }, // O15
  { trader: 'T2', side: 'sell', priceCents: 10020, quantity: 400 }, // O16
  { trader: 'T3', side: 'sell', priceCents: 10025, quantity: 200 }, // O17
  { trader: 'T4', side: 'sell', priceCents: 10030, quantity: 350 }, // O18
  { trader: 'T5', side: 'sell', priceCents: 10040, quantity: 500 }, // O19
  { trader: 'T1', side: 'sell', priceCents: 10050, quantity: 600 }, // O20
];

// Run against a fresh copy of the starting book, one step at a time.
const REPLAY_STEPS = [
  // Sweeps both 100.05 asks (O11 then O12, time priority) and part of O13.
  { action: 'place', order: { trader: 'T1', side: 'buy', priceCents: 10010, quantity: 400 } }, // O21
  // Hits both 99.95 bids, then part of O3 at 99.90.
  { action: 'place', order: { trader: 'T5', side: 'sell', priceCents: 9990, quantity: 350 } }, // O22
  // Nothing crosses, so it rests and becomes the new best bid.
  { action: 'place', order: { trader: 'T2', side: 'buy', priceCents: 10000, quantity: 200 } }, // O23
  { action: 'cancel', orderId: 'O4' },
  // Fills O23 at 100.00, then the remaining 100 rests as the new best ask.
  { action: 'place', order: { trader: 'T4', side: 'sell', priceCents: 9995, quantity: 300 } }, // O24
  // Walks up three ask levels and partially fills O15.
  { action: 'place', order: { trader: 'T5', side: 'buy', priceCents: 10020, quantity: 600 } }, // O25
];
