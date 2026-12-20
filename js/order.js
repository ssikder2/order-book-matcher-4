// order.js
// One order and its lifecycle. An order only ever moves forward:
//
//   OPEN ──fill──> PARTIALLY FILLED ──fill──> FILLED
//     │                   │
//     └──────cancel───────┴──────> CANCELLED
//
// Prices are stored as whole cents (10005 means 100.05) so that adding and
// comparing prices never runs into floating point rounding surprises.

const STATUS = {
  OPEN: 'open',
  PARTIAL: 'partially filled',
  FILLED: 'filled',
  CANCELLED: 'cancelled',
};

// Turns 10005 into "100.05" for display.
function formatPrice(priceCents) {
  return (priceCents / 100).toFixed(2);
}

// Builds a fresh order. `step` is the engine's event counter, which doubles
// as the arrival time used for time priority.
function createOrder(id, step, request) {
  const order = {
    id: id,
    arrivalStep: step,
    trader: request.trader,
    side: request.side,
    priceCents: request.priceCents,
    quantity: request.quantity,
    filledQuantity: 0,
    remainingQuantity: request.quantity,
    status: STATUS.OPEN,
    history: [],
  };
  addHistory(order, step, `Placed: ${request.side} ${request.quantity} @ ${formatPrice(request.priceCents)}`);
  return order;
}

function addHistory(order, step, text) {
  order.history.push({ step: step, text: text });
}

// An order is "resting" while it can still trade or be cancelled.
function isResting(order) {
  return order.status === STATUS.OPEN || order.status === STATUS.PARTIAL;
}

// Records that `quantity` of this order traded at `priceCents`.
function applyFill(order, quantity, priceCents, tradeId, step) {
  order.filledQuantity += quantity;
  order.remainingQuantity -= quantity;
  order.status = order.remainingQuantity === 0 ? STATUS.FILLED : STATUS.PARTIAL;
  addHistory(
    order,
    step,
    `${tradeId}: filled ${quantity} @ ${formatPrice(priceCents)}, ${order.remainingQuantity} left → ${order.status}`
  );
}

function applyCancel(order, step) {
  order.status = STATUS.CANCELLED;
  addHistory(order, step, `Cancelled with ${order.remainingQuantity} unfilled`);
}
