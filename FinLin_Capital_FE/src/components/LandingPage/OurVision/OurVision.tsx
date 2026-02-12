const visionSteps = [
  {
    number: "1",
    title: "LEARN SAFELY",
    description: "Practice trading in a risk free virtual market",
  },
  {
    number: "2",
    title: "PROGRESSION ACCOUNTS",
    description: "Move to higher level virtual account as you improve and consistently perform",
  },
  {
    number: "3",
    title: "REAL WORLD SKILL BUILDING",
    description: "Develop habits that prepare you for real trading",
  },
];

const OurVision = () => {
  return (
    <section className="relative my-28 overflow-hidden rounded-3xl shadow-inner shadow-black/40">
      {/* Enhanced Background with animated gradients */}
      <div className="absolute inset-0 z-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800" />
      <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/5 via-transparent to-emerald-400/5" />
      
      {/* Animated background elements */}
      <div className="absolute top-1/4 left-0 h-48 w-48 rounded-full bg-emerald-400/10 blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-0 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl animate-pulse delay-1000" />

      {/* Content */}
      <div className="relative z-10 px-6 py-16 text-white sm:px-12 lg:px-20">
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-8 md:grid-cols-3">
            {visionSteps.map((step, index) => (
              <div
                key={step.number}
                className="group relative space-y-4 rounded-2xl border border-white/20 bg-white/5 p-8 backdrop-blur-sm transition-all hover:border-emerald-300/50 hover:bg-white/10 hover:scale-105 hover:shadow-xl hover:shadow-emerald-400/20"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                {/* Step Number with enhanced styling */}
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/30 to-emerald-500/30 text-2xl font-bold text-emerald-300 ring-2 ring-emerald-400/30 shadow-lg shadow-emerald-400/20 transition-all group-hover:scale-110 group-hover:ring-emerald-400/50">
                    {step.number}
                  </div>
                  <div className="h-px flex-1 bg-gradient-to-r from-emerald-400/50 via-emerald-400/30 to-transparent transition-all group-hover:from-emerald-400/70" />
                </div>

                {/* Title */}
                <h3 className="text-xl font-bold uppercase tracking-wide text-white sm:text-2xl transition-colors group-hover:text-emerald-300">
                  {step.title}
                </h3>

                {/* Description */}
                <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default OurVision;
