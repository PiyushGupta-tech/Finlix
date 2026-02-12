import {
  FlagIcon,
  StarIcon,
  HeartIcon,
  Bars3Icon,
  BookOpenIcon,
} from "@heroicons/react/24/outline";

const solutions = [
  {
    icon: FlagIcon,
    label: "Objectives",
  },
  {
    icon: StarIcon,
    label: "Feedback",
  },
  {
    icon: HeartIcon,
    label: "Engagement",
  },
  {
    icon: Bars3Icon,
    label: "Performance",
  },
  {
    icon: BookOpenIcon,
    label: "Learning",
  },
];

const StrategicSolutions = () => {
  return (
    <section className="relative py-80 overflow-hidden rounded-3xl px-6 sm:px-12 lg:px-20 h-[100vh]">
      {/* Enhanced Background with animated gradients */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800" />
      <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/5 via-transparent to-emerald-400/5" />
      
      {/* Animated background orbs */}
      <div className="absolute top-20 left-20 h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl animate-pulse" />
      <div className="absolute bottom-20 right-20 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl animate-pulse delay-1000" />
      <div className="absolute top-1/2 left-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300/10 blur-3xl animate-pulse delay-500" />
      
      {/* Content */}
      <div className="relative z-10 mx-auto max-w-6xl text-center">
        {/* Main Title with animation */}
        <h1 className="text-6xl font-bold text-white sm:text-7xl lg:text-8xl animate-fade-in bg-gradient-to-r from-white via-emerald-200 to-white bg-clip-text text-transparent">
          FinLix
        </h1>
        
        {/* Tagline */}
        <p className="mt-4 text-xl text-white sm:text-2xl lg:text-3xl animate-fade-in delay-200">
          The Trading Success Platform
        </p>

        {/* Icons Grid with enhanced animations */}
        <div className="mt-16 flex flex-wrap items-center justify-center gap-8 sm:gap-12 lg:gap-16">
          {solutions.map(({ icon: Icon, label }, index) => (
            <div 
              key={label} 
              className="flex flex-col items-center animate-fade-in"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Neumorphic Emerald Circle with enhanced effects */}
              <div className="group relative">
                {/* Outer glow/shadow for neumorphic effect */}
                <div className="absolute inset-0 rounded-full bg-emerald-400/30 blur-2xl opacity-60 group-hover:opacity-100 transition-all duration-300 group-hover:scale-125" />
                
                {/* Main circle with neumorphic styling */}
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-700 shadow-[inset_0_-2px_4px_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.2),0_4px_12px_rgba(0,0,0,0.15)] transition-all duration-300 group-hover:scale-110 group-hover:shadow-[inset_0_-2px_4px_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.3),0_6px_20px_rgba(16,185,129,0.4)] sm:h-24 sm:w-24 lg:h-28 lg:w-28">
                  {/* Inner highlight for depth */}
                  <div className="absolute inset-[2px] rounded-full bg-gradient-to-br from-white/25 via-transparent to-transparent" />
                  
                  {/* Icon with enhanced styling */}
                  <Icon className="relative z-10 h-8 w-8 text-white drop-shadow-sm transition-all group-hover:scale-110 sm:h-10 sm:w-10 lg:h-12 lg:w-12" strokeWidth={2} />
                </div>
              </div>
              
              {/* Label with hover effect */}
              <p className="mt-4 text-sm font-semibold text-white transition-colors group-hover:text-emerald-300 sm:text-base lg:text-lg">
                {label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StrategicSolutions;
