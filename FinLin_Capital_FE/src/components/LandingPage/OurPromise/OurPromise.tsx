const OurPromise = () => {
  return (
    <section className="relative my-28 overflow-hidden rounded-3xl px-6 py-20 sm:px-12 lg:px-20">
      {/* Enhanced Background with animated gradients */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800" />
      <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/5 via-transparent to-emerald-400/5" />
      
      {/* Animated background elements */}
      <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl animate-pulse" />
      <div className="absolute bottom-0 left-0 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl animate-pulse delay-1000" />
      
      {/* Content */}
      <div className="relative z-10 mx-auto max-w-4xl">
        {/* Title at top with animation */}
        <h1 className="mb-12 text-center text-5xl font-bold text-white/90 sm:text-6xl lg:text-7xl animate-fade-in">
          FinLix
        </h1>

        {/* Three Chat Bubble Boxes with enhanced animations */}
        <div className="flex flex-col items-center gap-6">
          {/* Box 1: FINLIX */}
          <div className="w-full rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-500 px-8 py-6 shadow-lg shadow-emerald-400/20 sm:px-10 sm:py-8 transform transition-all hover:scale-105 hover:shadow-xl hover:shadow-emerald-400/30">
            <h2 className="text-center text-2xl font-bold uppercase tracking-wide text-slate-900 sm:text-3xl lg:text-4xl">
              FINLIX
            </h2>
          </div>

          {/* Box 2: Unlock your capital */}
          <div className="w-full rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-500 px-8 py-6 shadow-lg shadow-emerald-400/20 sm:px-10 sm:py-8 transform transition-all hover:scale-105 hover:shadow-xl hover:shadow-emerald-400/30">
            <p className="text-center text-lg font-semibold text-slate-900 sm:text-xl lg:text-2xl">
              Unlock your capital through your skillset
            </p>
          </div>

          {/* Box 3: Benefits (larger box) */}
          <div className="w-full rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-500 px-8 py-8 shadow-lg shadow-emerald-400/20 sm:px-10 sm:py-10 transform transition-all hover:scale-105 hover:shadow-xl hover:shadow-emerald-400/30">
            <div className="space-y-4 text-center">
              <p className="text-lg font-bold text-slate-900 sm:text-xl lg:text-2xl">
                No time Limit ! 24/7 support ! upto 70% profit split !
              </p>
              <p className="text-base font-semibold text-slate-800 sm:text-lg lg:text-xl">
                guidance and mentorship
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OurPromise;
