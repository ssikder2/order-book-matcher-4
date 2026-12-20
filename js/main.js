// main.js
// Connects the page to the matching engine: reads the form, runs actions,
// and re-renders after every change.

const engine = new MatchingEngine();

// Display-only state that is not part of the market itself.
const ui = {
  selectedOrderId: null,
  statusFilter: 'all',
  lastTradeIds: new Set(),
  replayTimer: null,
};

const byId = (id) => document.getElementById(id);
const elements = {
  form: byId('order-form'),
  trader: byId('trader'),
  price: byId('price'),
  quantity: byId('quantity'),
  message: byId('message'),
  replayButton: byId('replay-button'),
  resetButton: byId('reset-button'),
  statusFilter: byId('status-filter'),
  statBid: byId('stat-bid'),
  statAsk: byId('stat-ask'),
  statSpread: byId('stat-spread'),
  statLast: byId('stat-last'),
  statVolume: byId('stat-volume'),
  statTrades: byId('stat-trades'),
  asks: byId('asks'),
  bids: byId('bids'),
  spread: byId('spread'),
  tradeRows: byId('trade-rows'),
  tradesEmpty: byId('trades-empty'),
  orderRows: byId('order-rows'),
  ordersEmpty: byId('orders-empty'),
  history: byId('history'),
};

function showMessage(text, kind) {
  elements.message.textContent = text;
  elements.message.className = `message ${kind}`;
}

function loadStartingBook() {
  engine.reset();
  for (const request of STARTING_ORDERS) engine.placeLimitOrder(request);
  ui.selectedOrderId = null;
  ui.lastTradeIds = new Set();
}

// Shared handling for any place or cancel result.
function showResult(result, prefix) {
  if (!result.ok) {
    showMessage(prefix + result.message, 'error');
    return;
  }
  ui.lastTradeIds = new Set(result.trades.map((trade) => trade.id));
  ui.selectedOrderId = result.order.id;
  showMessage(prefix + result.message, result.trades.length ? 'success' : 'info');
  renderAll(engine, ui, elements);
}

function readOrderForm() {
  const form = new FormData(elements.form);
  return {
    trader: form.get('trader'),
    side: form.get('side'),
    priceCents: Math.round(Number(form.get('price')) * 100),
    quantity: Number(form.get('quantity')),
  };
}

function stopReplay() {
  clearTimeout(ui.replayTimer);
  ui.replayTimer = null;
  elements.replayButton.disabled = false;
}

// Resets to the starting book, then runs each scripted step with a pause
// so the visitor can watch the book and tape change.
function runReplay() {
  stopReplay();
  loadStartingBook();
  renderAll(engine, ui, elements);
  showMessage('Replaying the sample session from the starting book…', 'info');
  elements.replayButton.disabled = true;

  let stepIndex = 0;
  const runNextStep = () => {
    if (stepIndex >= REPLAY_STEPS.length) {
      stopReplay();
      return;
    }
    const step = REPLAY_STEPS[stepIndex];
    stepIndex += 1;
    const result = step.action === 'cancel'
      ? engine.cancelOrder(step.orderId)
      : engine.placeLimitOrder(step.order);
    showResult(result, `Step ${stepIndex} of ${REPLAY_STEPS.length}: `);
    ui.replayTimer = setTimeout(runNextStep, 1400);
  };
  ui.replayTimer = setTimeout(runNextStep, 600);
}

// ----- Event wiring -----

elements.trader.innerHTML = TRADERS.map((name) => `<option>${name}</option>`).join('');

elements.form.addEventListener('submit', (event) => {
  event.preventDefault();
  stopReplay();
  showResult(engine.placeLimitOrder(readOrderForm()), '');
});

elements.replayButton.addEventListener('click', runReplay);

elements.resetButton.addEventListener('click', () => {
  stopReplay();
  loadStartingBook();
  showMessage('Book reset to the 20 starting orders.', 'info');
  renderAll(engine, ui, elements);
});

elements.statusFilter.addEventListener('change', () => {
  ui.statusFilter = elements.statusFilter.value;
  renderAll(engine, ui, elements);
});

// Clicking a price level copies its price into the order form.
document.querySelector('.book').addEventListener('click', (event) => {
  const row = event.target.closest('[data-price]');
  if (!row) return;
  elements.price.value = row.dataset.price;
  elements.quantity.focus();
});

// Cancel buttons and order selection in the orders table and trade tape.
document.addEventListener('click', (event) => {
  const cancelButton = event.target.closest('[data-cancel]');
  if (cancelButton) {
    showResult(engine.cancelOrder(cancelButton.dataset.cancel), '');
    return;
  }
  const selectable = event.target.closest('[data-select]');
  if (selectable) {
    ui.selectedOrderId = selectable.dataset.select;
    renderAll(engine, ui, elements);
  }
});

loadStartingBook();
renderAll(engine, ui, elements);
showMessage('20 resting orders loaded. Place an order or replay the sample session.', 'info');
