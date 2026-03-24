"use client";

import ScrollReveal from "@/components/ScrollReveal/ScrollReveal";

export default function RulesPage() {
  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 text-white">
      <div className="mx-auto max-w-4xl px-6 lg:px-8">
        <ScrollReveal variant="zoom-in" delay={0}>
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-black text-emerald-300 sm:text-5xl lg:text-6xl">
            Rules
          </h1>
        </header>
        </ScrollReveal>

        <div className="space-y-12">
          {/* Phase 1 */}
          <ScrollReveal variant="zoom-in" delay={100}>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
            <h2 className="mb-6 text-2xl font-bold text-emerald-300 sm:text-3xl">
              Phase 1
            </h2>
            <ul className="space-y-4 text-slate-200">
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Profit Target: +10% (no time limit).</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Daily Drawdown: 3% max.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Max Overall Drawdown: 6%.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>At least 10 active trading days per month.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Best day ≤ 30% of total profits.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Cannot hold more than 40% of account equity in a single position.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Products allowed: Equity, Futures and Options</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span><strong>Each transaction will incur a 15 INR Commission</strong></span>
              </li>
            </ul>
          </div>
          </ScrollReveal>

          <div className="flex items-center justify-center py-4">
            <div className="h-px w-24 bg-emerald-400/50" />
          </div>

          {/* Phase 2 */}
          <ScrollReveal variant="zoom-in" delay={150}>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
            <h2 className="mb-6 text-2xl font-bold text-emerald-300 sm:text-3xl">
              Phase 2
            </h2>
            <ul className="space-y-4 text-slate-200">
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Profit Target: +8% (no time limit).</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Daily Drawdown: 3%.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Max Overall Drawdown: 6%.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Must trade at least 15 days in this phase.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Cannot exceed 40% of account balance per position.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Must have at least 48% winning days.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  News Rule: No trading during stock-specific announcements (earnings, board
                  meetings, RBI policy, Union Budget).
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  Circuit Breaker Rule: No trading in stocks that hit upper/lower circuit on the
                  day.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span><strong>Each transaction will incur a 15 INR Commission</strong></span>
              </li>
            </ul>
          </div>
          </ScrollReveal>

          <div className="flex items-center justify-center py-4">
            <div className="h-px w-24 bg-emerald-400/50" />
          </div>

          {/* Funded Account */}
          <ScrollReveal variant="zoom-in" delay={200}>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
            <h2 className="mb-6 text-2xl font-bold text-emerald-300 sm:text-3xl">
              Funded Account (After Passing Phase 2)
            </h2>
            <ul className="space-y-4 text-slate-200">
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Drawdown: Same as verification (3% daily / 6% max).</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Must trade at least 15 days in this phase.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Cannot exceed 40% of account balance per position.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>Must have at least 48% winning days.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  News Rule: No trading during stock-specific announcements (earnings, board
                  meetings, RBI policy, Union Budget).
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  Circuit Breaker Rule: No trading in stocks that hit upper/lower circuit on the
                  day.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span><strong>Each transaction will incur a 15 INR Commission</strong></span>
              </li>
            </ul>

            <div className="mt-8 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-6">
              <h3 className="mb-4 text-xl font-semibold text-emerald-300">Payout:</h3>
              <ul className="space-y-3 text-slate-200">
                <li className="flex items-start gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                  <span>First payout after 15 calendar days in funded stage.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                  <span>Payout ratio: 60%</span>
                </li>
              </ul>
            </div>
          </div>
          </ScrollReveal>

          <div className="flex items-center justify-center py-4">
            <div className="h-px w-24 bg-emerald-400/50" />
          </div>

          {/* General Rules */}
          <ScrollReveal variant="zoom-in" delay={250}>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
            <h2 className="mb-6 text-2xl font-bold text-emerald-300 sm:text-3xl">
              General Rules applied to Phase 1, Phase 2 and Funded Account
            </h2>
            <ul className="space-y-4 text-slate-200">
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  <strong className="text-white">Reverse Trading and Group Hedging:</strong> Reverse trading involves taking
                  opposite positions on the same asset using multiple accounts,
                  effectively eliminating personal risk. Similarly, group hedging occurs
                  when multiple traders coordinate positions to reduce individual
                  exposure. These practices disrupt the integrity of the trading
                  environment and prevent fair evaluation of trading skills. To ensure
                  fairness, both are prohibited.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  <strong className="text-white">Exploiting Inefficiencies of Trading Platforms and Other Practices:</strong> This
                  involves exploiting data feeds, including latency arbitrage, reverse
                  arbitrage, gap trading, toxic order flow, tick scalping, and server
                  execution
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  <strong className="text-white">Usage of Public Third-Party Expert Advisors (EAs):</strong> The use of public
                  third-party EAs is restricted
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  <strong className="text-white">One-Sided Bets:</strong> Taking positions in a single direction without proper
                  analysis or consideration of market trends, often leading to excessive
                  exposure.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  <strong className="text-white">Grid Trading:</strong> To execute a grid trading strategy, traders place buy and
                  sell orders at regular intervals above and below a set price, aiming to
                  capture profits as the market fluctuates. However, this method often
                  resembles gambling, as it relies on market movement in either direction
                  without factoring in market conditions or analysis.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  <strong className="text-white">High-frequency trading (HFT):</strong> HFT involves holding trades for 60
                  seconds or less. While these trades may offer quick profit opportunities,
                  they can lead to unfair advantages, which goes against our commitment
                  to fair trading. To ensure a level playing field, HFT is not
                  permitted. Additionally, executing an unusually high number of trades per
                  hour may also be flagged as HFT. Accounts displaying such patterns
                  will be subject to review, and necessary actions may be taken to uphold
                  our fair trading standards.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  <strong className="text-white">Martingale:</strong> The strategy involves increasing positional notional volume
                  after each trade, aiming to recover previous losses or amplify winnings
                  on subsequent trades. This involves doubling down after a losing trade.
                  Martingale trading is allowed for all challenges, Instant Funding Micro
                  and IF1 accounts. For Instant Funding accounts, traders can add to
                  losing positions but must avoid continuously doubling lot sizes after
                  losses.
                </span>
              </li>
            </ul>
          </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}

