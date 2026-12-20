// orderBook.js
// The resting orders, organised for price-time priority.
//
// Each side is an array of price levels kept in priority order:
//   bids (buy side):  highest price first
//   asks (sell side): lowest price first
// Each level holds a FIFO queue: the earliest order sits at index 0.
//
//   asks  [ 100.05: [O11, O12] , 100.10: [O13, O14] , ... ]
//   bids  [  99.95: [O1, O2]   ,  99.90: [O3, O4]   , ... ]
//
// So the next order to trade on a side is always levels[0].orders[0].

class OrderBook {
  constructor() {
    this.bids = [];
    this.asks = [];
  }

  levelsFor(side) {
    return side === 'buy' ? this.bids : this.asks;
  }

  // True when priceA should sit ahead of priceB on the given side.
  isBetterPrice(side, priceA, priceB) {
    return side === 'buy' ? priceA > priceB : priceA < priceB;
  }

  // Adds an order to the back of the queue at its price, creating the
  // level in the right sorted position if it does not exist yet.
  addOrder(order) {
    const levels = this.levelsFor(order.side);
    let index = 0;
    while (index < levels.length && this.isBetterPrice(order.side, levels[index].priceCents, order.priceCents)) {
      index += 1;
    }
    const level = levels[index];
    if (level && level.priceCents === order.priceCents) {
      level.orders.push(order);
    } else {
      levels.splice(index, 0, { priceCents: order.priceCents, orders: [order] });
    }
  }

  // The best level on a side, or null when that side is empty.
  bestLevel(side) {
    const levels = this.levelsFor(side);
    return levels.length > 0 ? levels[0] : null;
  }

  // Takes an order out of its queue and drops the level if it is now empty.
  removeOrder(order) {
    const levels = this.levelsFor(order.side);
    const levelIndex = levels.findIndex((level) => level.priceCents === order.priceCents);
    if (levelIndex === -1) return false;

    const queue = levels[levelIndex].orders;
    const position = queue.indexOf(order);
    if (position === -1) return false;

    queue.splice(position, 1);
    if (queue.length === 0) levels.splice(levelIndex, 1);
    return true;
  }

  // A summary of one side for display: total quantity and order count per price.
  depth(side) {
    return this.levelsFor(side).map((level) => {
      let quantity = 0;
      for (const order of level.orders) quantity += order.remainingQuantity;
      return { priceCents: level.priceCents, quantity: quantity, orderCount: level.orders.length };
    });
  }
}
