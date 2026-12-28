import type { AtlasNode } from "./types";

// Sample starting map. Everything here can be edited or removed in the studio.
const SEED: [string, string, [string, string][]][] = [
  ["Liquidity", "Where orders gather, and why price is often drawn towards them.", [
    ["Buy-side Liquidity", "Resting buy orders, typically found above recent highs."],
    ["Sell-side Liquidity", "Resting sell orders, typically found below recent lows."],
    ["Equal Highs", "Highs that stall at a similar level."],
    ["Equal Lows", "Lows that hold at a similar level."],
    ["Liquidity Pools", "Areas where many orders are likely to cluster."],
    ["Liquidity Sweeps", "A move through a level that takes resting orders."],
  ]],
  ["Market Structure", "The sequence of highs and lows that describes direction.", [
    ["Swing Highs", "A peak with lower prices on both sides."],
    ["Swing Lows", "A trough with higher prices on both sides."],
    ["Break of Structure", "Price moving beyond a prior swing in the direction of the trend."],
    ["Market Structure Shifts", "An early sign that direction may be changing."],
    ["Trend Development", "How a trend forms, extends and tires."],
  ]],
  ["Price Action", "What price itself shows, candle by candle.", [
    ["Candlestick Behaviour", "Reading the open, high, low and close together."],
    ["Wicks", "Prices that were reached and not held."],
    ["Gaps", "Areas where no trading took place between prices."],
    ["Fair Value Gaps", "An imbalance left behind by a fast move."],
    ["Displacement", "A strong, decisive movement away from a level."],
  ]],
  ["Trading Concepts", "The working ideas that connect analysis to a decision.", [
    ["Timeframes", "Seeing the same market at different scales."],
    ["Trading Sessions", "How activity changes through the day."],
    ["Confluence", "Several independent observations agreeing."],
  ]],
  ["Risk Management", "Deciding what can be lost before considering what might be gained.", [
    ["Position Sizing", "Matching the size of a trade to the risk accepted."],
    ["Stop Placement", "Choosing where an idea is proven wrong."],
    ["Risk and Reward", "Comparing possible loss with possible gain."],
    ["Drawdown", "A fall from a previous peak in capital."],
  ]],
  ["Trading Psychology", "The discipline that keeps a method intact under pressure.", [
    ["Patience", "Waiting for conditions rather than creating them."],
    ["Discipline", "Following the plan when it is uncomfortable."],
    ["Fear of Missing Out", "The urge to chase a move already under way."],
    ["Reviewing Mistakes", "Turning errors into specific lessons."],
  ]],
];

const RELATED = [
  ["equal-highs", "buy-side-liquidity"],
  ["equal-lows", "sell-side-liquidity"],
  ["liquidity-sweeps", "wicks"],
  ["swing-highs", "buy-side-liquidity"],
  ["swing-lows", "sell-side-liquidity"],
  ["displacement", "fair-value-gaps"],
  ["displacement", "market-structure-shifts"],
  ["stop-placement", "liquidity-pools"],
  ["patience", "fear-of-missing-out"],
  ["reviewing-mistakes", "discipline"],
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function seed(): AtlasNode[] {
  const at = new Date().toISOString();
  const make = (title: string, description: string, parentId: string | null, order: number): AtlasNode => {
    const id = slug(title);
    const related = RELATED.filter(([a]) => a === id).map(([, b]) => b);
    const data = { title, description, parentId, body: "", videos: [], images: [], pdfs: [], related };
    return { id, order, archived: false, draft: data, live: data, createdAt: at, updatedAt: at };
  };
  return SEED.flatMap(([title, description, topics], i) => [
    make(title, description, null, i),
    ...topics.map(([t, d], j) => make(t, d, slug(title), j)),
  ]);
}
