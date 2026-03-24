"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Variant = "zoom-in" | "zoom-out" | "fade-up" | "fade-down";
type Delay = 0 | 50 | 100 | 150 | 200 | 250 | 300 | 400 | 500;

interface ScrollRevealProps {
  children: ReactNode;
  variant?: Variant;
  delay?: Delay;
  className?: string;
  threshold?: number;
  rootMargin?: string;
}

const DELAY_CLASSES: Record<Delay, string> = {
  0: "scroll-reveal-delay-0",
  50: "scroll-reveal-delay-50",
  100: "scroll-reveal-delay-100",
  150: "scroll-reveal-delay-150",
  200: "scroll-reveal-delay-200",
  250: "scroll-reveal-delay-250",
  300: "scroll-reveal-delay-300",
  400: "scroll-reveal-delay-400",
  500: "scroll-reveal-delay-500",
};

const VARIANT_CLASSES: Record<Variant, string> = {
  "zoom-in": "scroll-reveal-zoom-in",
  "zoom-out": "scroll-reveal-zoom-out",
  "fade-up": "scroll-reveal-fade-up",
  "fade-down": "scroll-reveal-fade-down",
};

export default function ScrollReveal({
  children,
  variant = "zoom-in",
  delay = 0,
  className = "",
  threshold = 0.1,
  rootMargin = "0px 0px -30px 0px",
}: ScrollRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsVisible(true);
      },
      { threshold, rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  const animateClass = isVisible ? "scroll-reveal-visible" : "";
  const variantClass = VARIANT_CLASSES[variant];
  const delayClass = DELAY_CLASSES[delay];

  const combinedClass = `scroll-reveal-base ${variantClass} ${delayClass} ${animateClass} ${className}`.trim();

  return (
    <div ref={ref} className={combinedClass} data-reveal-component>
      {children}
    </div>
  );
}
