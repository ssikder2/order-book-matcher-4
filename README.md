# Tickbook

A browser-based **limit order book** that matches buy and sell orders by **price-time priority**: the best price fills first, and among orders at the same price the earliest one fills first. You can place and cancel orders and watch the book, the trade tape and each order's lifecycle update live.

Inspired by problems in exchange trading. Every exchange runs a matching engine like this, and market making is built on top of it. Ticker, traders and orders are all made up.

**Live:** https://ssikder2.github.io/order-book-matcher-4/

## What you can do

- Place buy or sell limit orders. They match against resting orders by price-time priority, including partial fills across several price levels.
- See the live order book (total quantity and order count at each price, with depth bars) and a trade tape listing each fill's price, quantity, and buy and sell order IDs.
- Follow any order through its lifecycle (open → partially filled → filled, or cancelled), cancel any resting order, and read its step-by-step history.
- Press **Replay sample session** to reset to the starting book and watch a scripted run of five orders and one cancel.

The book opens with 20 resting orders for the made-up ticker `ACME`, placed by traders `T1` to `T5`.

## How it works

```
              incoming order (e.g. BUY 400 @ 100.10)
                          │
                          ▼
   ┌──── best ask level crosses the limit price? ────┐
   │ yes                                             │ no
   ▼                                                 ▼
 trade with the FIRST order in that level's    leftover quantity rests
 FIFO queue: qty = min(both remaining),        on the book at its limit
 price = resting order's price                 price (back of the queue)
   │
   └── repeat until filled or no longer crossing
```

The book keeps each side as an **array of price levels in priority order** (bids highest first, asks lowest first). Each level holds a **FIFO queue** of orders. So the next order to trade is always `levels[0].orders[0]`.

```
asks  [ 100.05: [O11, O12],  100.10: [O13, O14],  ... ]
bids  [  99.95: [O1,  O2 ],   99.90: [O3,  O4 ],  ... ]
```

### Files

| File | Job |
|---|---|
| `js/order.js` | Order record, lifecycle states, fill and cancel transitions, price formatting |
| `js/orderBook.js` | Sorted price levels with a FIFO queue per level; add, remove, best level, depth summary |
| `js/matchingEngine.js` | Validates requests, runs the matching loop, records trades, handles cancels |
| `js/sampleData.js` | The 20 starting orders and the scripted replay session |
| `js/render.js` | Draws stats, the book ladder, the trade tape, the orders table and the lifecycle panel |
| `js/main.js` | Reads the form, wires up the buttons, runs the replay timer |

## How to run it

Open `index.html` in any modern browser. No server, build step or network is needed, and it works offline. It is also served as-is by GitHub Pages.

## Design decisions and tradeoffs

- **Prices are stored as whole cents** (`10005` = 100.05). Comparing and subtracting integers avoids floating point surprises such as `100.1 - 100.05`.
- **A sorted array of levels, not a tree.** Adding a new price level takes a linear scan, which is fine for a few dozen levels and much easier to read. A real engine would use a balanced tree or an array indexed by tick.
- **Cancels search the level for the order.** That is also linear. A real engine keeps a map from order ID to its position so a cancel takes constant time.
- **Trades happen at the resting order's price.** This is the standard rule: the order that was already waiting sets the price.
- **A step counter is the clock.** Each place or cancel bumps `step`, which gives a strict arrival order without relying on wall-clock time.
- **Plain scripts instead of ES modules.** Browsers block module scripts on `file://` pages, so the files load as ordinary `<script defer>` tags in dependency order. That way the page works when opened straight from disk.
- **Rendering redraws everything** after each action. That is simple and fast enough at this size, so no diffing is needed.

## What I'd do next

- An ID-to-order index for constant-time cancels, and amend (change quantity or price) with the correct loss of time priority.
- Market orders and time-in-force options (immediate-or-cancel, fill-or-kill).
- Self-trade prevention, so a trader's buy cannot match their own sell.
- A small test page that runs scripted scenarios and checks the resulting book and trades.
- Keyboard shortcuts and a downloadable session log.

## Built with Claude Code

This project was built with [Claude Code](https://claude.com/claude-code) (AI-assisted). I directed the design and reviewed the code, and I can walk through every file.

Built by Shams Sikder.
