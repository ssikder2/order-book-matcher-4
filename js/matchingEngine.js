// matchingEngine.js
// Accepts new limit orders and cancels, matches them against the book, and
// keeps the full list of orders and trades.
//
// Matching an incoming order:
//   1. Look at the best level on the opposite side.
//   2. If its price crosses the incoming limit price, trade with the
//      earliest order in that level's queue (time priority).
//   3. Trade quantity = the smaller of the two remaining quantities,
//      at the resting order's price.
//   4. Repeat until the incoming order is filled or prices no longer cross.
//   5. Anything left over rests on the book at the incoming limit price.

const MAX_QUANTITY = 100000;

class MatchingEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.book = new OrderBook();
    this.orders = [];
    this.trades = [];
    this.step = 0; // increases on every place or cancel; used as the clock
    this.nextOrderNumber = 1;
    this.nextTradeNumber = 1;
  }

  findOrder(orderId) {
    return this.orders.find((order) => order.id === orderId) || null;
  }

  // request: { trader, side: 'buy' | 'sell', priceCents, quantity }
  // Returns { ok, message, order, trades }.
  placeLimitOrder(request) {
    const problem = findRequestProblem(request);
    if (problem) return { ok: false, message: problem, trades: [] };

    this.step += 1;
    const order = createOrder(`O${this.nextOrderNumber}`, this.step, request);
    this.nextOrderNumber += 1;
    this.orders.push(order);

    const newTrades = this.matchIncoming(order);

    if (order.remainingQuantity > 0) {
      this.book.addOrder(order);
      addHistory(order, this.step, `Resting ${order.remainingQuantity} on the book`);
    }
    return { ok: true, message: describePlacement(order, newTrades), order: order, trades: newTrades };
  }

  matchIncoming(incoming) {
    const oppositeSide = incoming.side === 'buy' ? 'sell' : 'buy';
    const newTrades = [];

    while (incoming.remainingQuantity > 0) {
      const level = this.book.bestLevel(oppositeSide);
      if (!level || !pricesCross(incoming, level.priceCents)) break;

      const resting = level.orders[0]; // earliest order at the best price
      const quantity = Math.min(incoming.remainingQuantity, resting.remainingQuantity);
      const trade = {
        id: `T${this.nextTradeNumber}`,
        step: this.step,
        priceCents: level.priceCents,
        quantity: quantity,
        buyOrderId: incoming.side === 'buy' ? incoming.id : resting.id,
        sellOrderId: incoming.side === 'sell' ? incoming.id : resting.id,
      };
      this.nextTradeNumber += 1;
      this.trades.push(trade);
      newTrades.push(trade);

      applyFill(resting, quantity, trade.priceCents, trade.id, this.step);
      applyFill(incoming, quantity, trade.priceCents, trade.id, this.step);

      if (resting.remainingQuantity === 0) this.book.removeOrder(resting);
    }
    return newTrades;
  }

  cancelOrder(orderId) {
    const order = this.findOrder(orderId);
    if (!order) return { ok: false, message: `No order with ID ${orderId}.`, trades: [] };
    if (!isResting(order)) {
      return { ok: false, message: `${orderId} is already ${order.status}, so it cannot be cancelled.`, trades: [] };
    }

    this.step += 1;
    this.book.removeOrder(order);
    applyCancel(order, this.step);
    return {
      ok: true,
      message: `${orderId} cancelled. ${order.remainingQuantity} unfilled removed from the book.`,
      order: order,
      trades: [],
    };
  }
}

// A buy crosses an ask priced at or below its limit; a sell crosses a bid
// priced at or above its limit.
function pricesCross(incoming, restingPriceCents) {
  return incoming.side === 'buy'
    ? incoming.priceCents >= restingPriceCents
    : incoming.priceCents <= restingPriceCents;
}

// Returns a human-readable problem, or null if the request is valid.
function findRequestProblem(request) {
  if (request.side !== 'buy' && request.side !== 'sell') return 'Side must be buy or sell.';
  if (!Number.isInteger(request.priceCents) || request.priceCents <= 0) {
    return 'Price must be a positive number with at most 2 decimals.';
  }
  if (!Number.isInteger(request.quantity) || request.quantity < 1 || request.quantity > MAX_QUANTITY) {
    return `Quantity must be a whole number from 1 to ${MAX_QUANTITY}.`;
  }
  if (!request.trader) return 'Pick a trader.';
  return null;
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function describePlacement(order, trades) {
  const label = `${order.id} ${order.side} ${order.quantity} @ ${formatPrice(order.priceCents)}`;
  if (trades.length === 0) return `${label} is resting on the book. Nothing on the other side crossed its price.`;

  const levelCount = new Set(trades.map((trade) => trade.priceCents)).size;
  const leftover = order.remainingQuantity > 0 ? `, ${order.remainingQuantity} resting` : ', fully filled';
  return `${label}: ${order.filledQuantity} filled in ${plural(trades.length, 'trade')} across ${plural(levelCount, 'price level')}${leftover}.`;
}
