"use client";

import {
  BookOpenIcon,
  ChartBarIcon,
  AcademicCapIcon,
  CpuChipIcon,
  TrophyIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";

const WhatFinlixOffers = () => {
  const offerings = [
    {
      icon: BookOpenIcon,
      title: "Learn",
      subtitle: "Structured trading courses",
      description: "Professional education covering fundamentals, technical analysis, and trading psychology.",
    },
    {
      icon: ChartBarIcon,
      title: "Practice",
      subtitle: "Simulated trading accounts",
      description: "Trade in realistic market conditions with virtual capital. No personal risk.",
    },
    {
      icon: AcademicCapIcon,
      title: "Get Qualified",
      subtitle: "Based on discipline & rules",
      description: "Demonstrate consistency and adherence to risk management to qualify.",
    },
  ];

  const courses = [
    {
      icon: BookOpenIcon,
      title: "Beginner Trading",
      description: "Market fundamentals, order types, and platform basics",
    },
    {
      icon: ChartBarIcon,
      title: "Technical / Price Action",
      description: "Chart patterns, indicators, and market structure analysis",
    },
    {
      icon: CpuChipIcon,
      title: "Risk Management & Psychology",
      description: "Position sizing, emotional control, and discipline building",
    },
    {
      icon: TrophyIcon,
      title: "Prop Trading Preparation",
      description: "Challenge rules, evaluation strategies, and consistency training",
    },
  ];

  const expectations = [
    "Video lessons with real examples",
    "Live Q&A sessions with mentors",
    "Interactive quizzes & assessments",
    "Downloadable trading templates",
    "Community discussion forums",
    "Progress tracking & certificates",
  ];

  return (
    <section className="relative w-full bg-slate-950 py-20 px-6 sm:px-12 lg:px-20">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* What Finlix Offers Section */}
        <div className="mb-24">
          <h2 className="text-4xl font-bold text-white mb-3">What Finlix Offers</h2>
          <p className="text-lg text-white/80 mb-12">A complete path from beginner to qualified trader</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {offerings.map((offering, index) => {
              const Icon = offering.icon;
              return (
                <div
                  key={index}
                  className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm hover:bg-white/10 transition-all"
                >
                  <div className="mb-4">
                    <Icon className="h-10 w-10 text-emerald-400" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{offering.title}</h3>
                  <p className="text-sm font-semibold text-emerald-400 mb-3">{offering.subtitle}</p>
                  <p className="text-sm text-white/70 leading-relaxed">{offering.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent mb-24" />

        {/* Course Offerings Section */}
        <div className="mb-24">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {courses.map((course, index) => {
              const Icon = course.icon;
              return (
                <div
                  key={index}
                  className="relative rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm hover:bg-white/10 transition-all"
                >
                  {/* Coming Soon Badge */}
                  <div className="absolute top-4 right-4">
                    <span className="inline-flex items-center rounded-full bg-emerald-500/20 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-400">
                      Coming Soon
                    </span>
                  </div>

                  <div className="mb-4">
                    <Icon className="h-10 w-10 text-emerald-400" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3">{course.title}</h3>
                  <p className="text-sm text-white/70 leading-relaxed pr-16">{course.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent mb-24" />

        {/* What to Expect Section */}
        <div>
          <h2 className="text-4xl font-bold text-white mb-3">What to Expect</h2>
          <p className="text-lg text-white/80 mb-12">When our courses launch, you&apos;ll get access to</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {expectations.map((expectation, index) => (
              <div
                key={index}
                className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm hover:bg-white/10 transition-all"
              >
                <div className="flex-shrink-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400/10">
                    <ClockIcon className="h-5 w-5 text-emerald-400" strokeWidth={2} />
                  </div>
                </div>
                <p className="text-base font-medium text-white">{expectation}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhatFinlixOffers;


