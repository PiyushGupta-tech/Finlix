"use client";

import Link from "next/link";
import { ArrowRightIcon, AcademicCapIcon, ArrowUpIcon } from "@heroicons/react/20/solid";

const LandingPage = () => {
  const whatsappCommunityLink = "https://chat.whatsapp.com/C4WAER2WDU6L5yvYYGb1Eb?mode=r_t";

  // Mock data for dashboard (in real app, this would come from API)
  const dashboardData = {
    livePL: 247.80,
    accountBalance: 14827.32,
    totalProfit: 4827.32,
    winRate: 73.8,
    profitTarget: 10000,
    equityGain: 48.27,
  };

  // Mock equity curve data points
  const equityCurveData = [
    { x: 0, y: 10000 },
    { x: 1, y: 10200 },
    { x: 2, y: 10500 },
    { x: 3, y: 10800 },
    { x: 4, y: 11200 },
    { x: 5, y: 11500 },
    { x: 6, y: 11800 },
    { x: 7, y: 12200 },
    { x: 8, y: 12500 },
    { x: 9, y: 12800 },
    { x: 10, y: 13200 },
    { x: 11, y: 13500 },
    { x: 12, y: 13800 },
    { x: 13, y: 14200 },
    { x: 14, y: 14827 },
  ];

  const maxY = Math.max(...equityCurveData.map(d => d.y));
  const minY = Math.min(...equityCurveData.map(d => d.y));
  const rangeY = maxY - minY;
  const chartHeight = 120;
  const chartWidth = 280;

  return (
    <section className="relative isolate w-full min-h-screen bg-slate-950">
      {/* Background with grid pattern */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
        {/* Floating dots */}
        <div className="absolute top-20 left-10 h-2 w-2 rounded-full bg-emerald-400/30 animate-pulse" />
        <div className="absolute top-40 right-20 h-1.5 w-1.5 rounded-full bg-emerald-400/20 animate-pulse delay-300" />
        <div className="absolute bottom-40 left-1/4 h-1 w-1 rounded-full bg-emerald-400/25 animate-pulse delay-700" />
        <div className="absolute top-1/2 right-1/4 h-1.5 w-1.5 rounded-full bg-emerald-400/20 animate-pulse delay-1000" />
      </div>

      {/* Content */}
      <div className="hero-home-section relative z-10 w-full py-12 lg:py-16">
        <div className="mx-auto w-full max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            
            {/* Left Section - Marketing Content */}
            <div className="space-y-8">
              {/* Education-First Badge */}
              <div className="hero-entrance hero-entrance-0 hero-badge inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 backdrop-blur-sm cursor-default">
                <AcademicCapIcon className="h-4 w-4 text-emerald-300" />
                <span className="text-sm font-semibold text-emerald-300">Education-First Trading Platform</span>
              </div>

              {/* Headlines */}
              <div className="space-y-2">
                <h1 className="hero-entrance hero-entrance-1 text-5xl font-black leading-tight text-white sm:text-6xl lg:text-7xl">
                  Learn Trading.
                </h1>
                <h1 className="hero-entrance hero-entrance-2 text-5xl font-black leading-tight text-white sm:text-6xl lg:text-7xl">
                  Trade Smart.
                </h1>
                <h1 className="hero-entrance hero-entrance-3 text-5xl font-black leading-tight text-emerald-400 sm:text-6xl lg:text-7xl">
                  Get Qualified.
                </h1>
              </div>

              {/* Description */}
              <p className="hero-entrance hero-entrance-4 text-lg leading-relaxed text-slate-300 sm:text-xl max-w-xl">
                Education-first prop trading platform. Learn professionally, trade in simulated markets, and qualify through consistency.
              </p>

              {/* CTAs */}
              <div className="hero-entrance hero-entrance-5 flex flex-wrap items-center gap-4 pt-4">
                <Link
                  href="/services"
                  className="hero-cta-primary group inline-flex items-center gap-2 rounded-full bg-emerald-400 px-8 py-4 text-base font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Start Trading Now
                  <ArrowRightIcon className="hero-cta-arrow h-5 w-5" />
                </Link>
                <Link
                  href={whatsappCommunityLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-cta-secondary group inline-flex items-center gap-2 rounded-full border-2 border-white/40 bg-white/10 px-8 py-4 text-base font-semibold text-white backdrop-blur-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  JOIN Community
                  <ArrowRightIcon className="hero-cta-arrow h-5 w-5" />
                </Link>
              </div>
            </div>

            {/* Right Section - Dashboard */}
            <div className="hero-entrance hero-entrance-6 relative">
              <div className="hero-dashboard-card rounded-2xl border border-white/10 bg-slate-900/50 backdrop-blur-sm p-6 space-y-6 shadow-2xl">
                {/* Live P&L Card */}
                <div className="flex justify-end">
                  <div className="hero-live-pl-card rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4 backdrop-blur-sm min-w-[180px]">
                    <div className="text-xs font-semibold text-emerald-300/80 mb-1">Live P&L</div>
                    <div className="flex items-center gap-2">
                      <div className="text-2xl font-bold text-emerald-400">
                        +₹{dashboardData.livePL.toFixed(2)}
                      </div>
                      {/* Mini chart icon */}
                      <div className="flex items-end gap-0.5 h-6">
                        <div className="w-1 h-2 bg-emerald-400/60 rounded-t" />
                        <div className="w-1 h-3 bg-emerald-400/60 rounded-t" />
                        <div className="w-1 h-4 bg-emerald-400 rounded-t" />
                        <div className="w-1 h-5 bg-emerald-400 rounded-t" />
                        <div className="w-1 h-4 bg-emerald-400/80 rounded-t" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Challenge Progress */}
                <div>
                  <div className="text-sm font-semibold text-slate-400 mb-1">Challenge Progress</div>
                  <div className="text-2xl font-bold text-white">Phase 1 Evaluation</div>
                </div>

                {/* Account Balance and Total Profit Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-1">Account Balance</div>
                    <div className="text-2xl font-bold text-white">
                      ₹{dashboardData.accountBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-1">Total Profit</div>
                    <div className="flex items-center gap-1">
                      <div className="text-2xl font-bold text-emerald-400">
                        +₹{dashboardData.totalProfit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <ArrowUpIcon className="h-5 w-5 text-emerald-400" />
                    </div>
                  </div>
          </div>

                {/* Win Rate and Profit Target Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-1">Win Rate</div>
                    <div className="text-2xl font-bold text-white">{dashboardData.winRate}%</div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-1">Profit Target</div>
                    <div className="text-2xl font-bold text-white">
                      ₹{dashboardData.profitTarget.toLocaleString('en-US')}
          </div>
        </div>
      </div>

                {/* Equity Curve */}
                <div>
                  <div className="text-xs font-semibold text-slate-400 mb-3">Equity Curve</div>
                  <div className="relative h-[120px]">
                    {/* SVG Chart */}
                    <svg
                      width={chartWidth}
                      height={chartHeight}
                      className="w-full h-full"
                      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                      preserveAspectRatio="none"
                    >
                      {/* Grid lines */}
                      {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
                        <line
                          key={ratio}
                          x1="0"
                          y1={ratio * chartHeight}
                          x2={chartWidth}
                          y2={ratio * chartHeight}
                          stroke="rgba(255,255,255,0.05)"
                          strokeWidth="1"
                        />
                      ))}
                      {/* Equity curve line */}
                      <polyline
                        points={equityCurveData.map((d, i) => {
                          const x = (i / (equityCurveData.length - 1)) * chartWidth;
                          const y = chartHeight - ((d.y - minY) / rangeY) * chartHeight;
                          return `${x},${y}`;
                        }).join(' ')}
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {/* Gradient fill under curve */}
                      <defs>
                        <linearGradient id="equityGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0.05" />
                        </linearGradient>
                      </defs>
                      <polygon
                        points={`0,${chartHeight} ${equityCurveData.map((d, i) => {
                          const x = (i / (equityCurveData.length - 1)) * chartWidth;
                          const y = chartHeight - ((d.y - minY) / rangeY) * chartHeight;
                          return `${x},${y}`;
                        }).join(' ')} ${chartWidth},${chartHeight}`}
                        fill="url(#equityGradient)"
                      />
                    </svg>
                    {/* Percentage gain */}
                    <div className="absolute top-0 right-0 text-lg font-bold text-emerald-400">
                      +{dashboardData.equityGain}%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LandingPage;
