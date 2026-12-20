// render.js
// Draws the engine's state into the page. These functions only read state;
// they never change the book. All values come from the engine (numbers,
// IDs, and trader names from a fixed list), so building HTML strings is safe.

// "partially filled" -> "partially-filled", for CSS class names.
function statusClass(status) {
  return 'status-' + status.replace(' ', '-');
}

function renderStats(engine, elements) {
  const bestBid = engine.book.bestLevel('buy');
  const bestAsk = engine.book.bestLevel('sell');
  const lastTrade = engine.trades[engine.trades.length - 1];
  let volume = 0;
  for (const trade of engine.trades) volume += trade.quantity;

  elements.statBid.textContent = bestBid ? formatPrice(bestBid.priceCents) : '–';
  elements.statAsk.textContent = bestAsk ? formatPrice(bestAsk.priceCents) : '–';
  elements.statSpread.textContent = bestBid && bestAsk ? formatPrice(bestAsk.priceCents - bestBid.priceCents) : '–';
  elements.statLast.textContent = lastTrade ? formatPrice(lastTrade.priceCents) : '–';
  elements.statVolume.textContent = volume.toLocaleString('en-US');
  elements.statTrades.textContent = String(engine.trades.length);
}

// The ladder: asks on top (highest price at the top, so the best ask sits
// just above the spread), then bids below (best bid just under the spread).
function renderBook(engine, elements) {
  const asks = engine.book.depth('sell');
  const bids = engine.book.depth('buy');

  // Depth bars are drawn as a percentage of the largest level on screen.
  let largest = 1;
  for (const level of asks.concat(bids)) largest = Math.max(largest, level.quantity);

  const levelRow = (level, side) => {
    const width = Math.round((level.quantity / largest) * 100);
    return `<button type="button" class="book-row ${side}" data-price="${formatPrice(level.priceCents)}"
      style="--depth:${width}%" title="Use ${formatPrice(level.priceCents)} in the order form">
      <span class="price">${formatPrice(level.priceCents)}</span>
      <span>${level.quantity.toLocaleString('en-US')}</span>
      <span>${level.orderCount}</span></button>`;
  };

  elements.asks.innerHTML = asks.length
    ? asks.slice().reverse().map((level) => levelRow(level, 'ask')).join('')
    : '<p class="empty">No sell orders</p>';
  elements.bids.innerHTML = bids.length
    ? bids.map((level) => levelRow(level, 'bid')).join('')
    : '<p class="empty">No buy orders</p>';

  elements.spread.textContent = asks.length && bids.length
    ? `Spread ${formatPrice(asks[0].priceCents - bids[0].priceCents)}`
    : 'One side of the book is empty';
}

// Newest trade first. Trades from the latest action get highlighted.
function renderTrades(engine, ui, elements) {
  const newestFirst = engine.trades.slice().reverse();
  elements.tradeRows.innerHTML = newestFirst
    .map((trade) => `<tr class="${ui.lastTradeIds.has(trade.id) ? 'is-new' : ''}">
        <td>${trade.id}</td>
        <td class="num">${formatPrice(trade.priceCents)}</td>
        <td class="num">${trade.quantity}</td>
        <td><button type="button" class="link" data-select="${trade.buyOrderId}">${trade.buyOrderId}</button></td>
        <td><button type="button" class="link" data-select="${trade.sellOrderId}">${trade.sellOrderId}</button></td>
      </tr>`)
    .join('');
  elements.tradesEmpty.hidden = engine.trades.length > 0;
}

// Newest order first, filtered by the status dropdown.
function renderOrders(engine, ui, elements) {
  const visible = engine.orders
    .filter((order) => ui.statusFilter === 'all' || order.status === ui.statusFilter)
    .reverse();

  elements.orderRows.innerHTML = visible
    .map((order) => {
      const selected = order.id === ui.selectedOrderId ? 'is-selected' : '';
      const cancelButton = isResting(order)
        ? `<button type="button" class="button small ghost" data-cancel="${order.id}">Cancel</button>`
        : '';
      return `<tr class="order-row ${selected}" data-select="${order.id}">
        <td><strong>${order.id}</strong></td>
        <td>${order.trader}</td>
        <td class="side-${order.side}">${order.side}</td>
        <td class="num">${formatPrice(order.priceCents)}</td>
        <td class="num">${order.quantity}</td>
        <td class="num">${order.filledQuantity}</td>
        <td><span class="pill ${statusClass(order.status)}">${order.status}</span></td>
        <td>${cancelButton}</td>
      </tr>`;
    })
    .join('');
  elements.ordersEmpty.hidden = visible.length > 0;
}

function renderHistory(engine, ui, elements) {
  const order = ui.selectedOrderId ? engine.findOrder(ui.selectedOrderId) : null;
  if (!order) {
    elements.history.innerHTML = '<p class="empty">Select an order to see its lifecycle.</p>';
    return;
  }
  const filledPercent = Math.round((order.filledQuantity / order.quantity) * 100);
  const entries = order.history
    .map((entry) => `<li><span class="step">#${entry.step}</span>${entry.text}</li>`)
    .join('');

  elements.history.innerHTML = `
    <div class="history-head">
      <strong>${order.id}</strong> · ${order.trader} ·
      <span class="side-${order.side}">${order.side}</span> ${order.quantity} @ ${formatPrice(order.priceCents)}
      <span class="pill ${statusClass(order.status)}">${order.status}</span>
    </div>
    <div class="progress" aria-label="${filledPercent}% filled"><span style="width:${filledPercent}%"></span></div>
    <p class="muted">${order.filledQuantity} of ${order.quantity} filled (${filledPercent}%)</p>
    <ol class="history-list">${entries}</ol>`;
}

function renderAll(engine, ui, elements) {
  renderStats(engine, elements);
  renderBook(engine, elements);
  renderTrades(engine, ui, elements);
  renderOrders(engine, ui, elements);
  renderHistory(engine, ui, elements);
}
