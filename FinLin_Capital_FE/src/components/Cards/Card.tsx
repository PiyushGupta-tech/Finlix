import type { ComponentType, ReactNode } from "react";

interface CardProps {
  Icon: ComponentType<{ className?: string }>;
  headingText: string;
  mainText: string;
  accent?: string;
  footerSlot?: ReactNode;
}

const Card: React.FC<CardProps> = ({
  Icon,
  headingText,
  mainText,
  accent,
  footerSlot,
}) => {
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-8 shadow-lg backdrop-blur transition duration-300 hover:-translate-y-2 hover:border-emerald-300/60 hover:shadow-emerald-500/10">
      <div className="pointer-events-none absolute -top-24 right-0 h-52 w-52 rounded-full bg-emerald-400/20 blur-3xl transition duration-500 group-hover:scale-150" />
      <div className="relative flex h-full flex-col gap-5">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/20 text-emerald-200 transition duration-300 group-hover:bg-emerald-400/30 group-hover:text-white">
          <Icon className="h-6 w-6" />
        </span>
        <header className="space-y-2">
          {accent && (
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-emerald-300">
              {accent}
            </p>
          )}
          <h3 className="text-2xl font-semibold text-white">{headingText}</h3>
        </header>
        <p className="text-sm leading-6 text-slate-200">{mainText}</p>
        {footerSlot && (
          <div className="mt-auto border-t border-white/10 pt-4 text-sm text-emerald-200">
            {footerSlot}
          </div>
        )}
      </div>
    </article>
  );
};

export default Card;
