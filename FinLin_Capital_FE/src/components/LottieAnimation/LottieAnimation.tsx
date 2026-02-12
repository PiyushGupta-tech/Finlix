"use client";

import { useEffect, useRef } from "react";
import lottie, { AnimationItem } from "lottie-web";

type LottieAnimationProps = {
  src: string;
  loop?: boolean;
  autoplay?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

const LottieAnimation = ({
  src,
  loop = true,
  autoplay = true,
  className = "",
  style = {},
}: LottieAnimationProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<AnimationItem | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Load animation
    animationRef.current = lottie.loadAnimation({
      container: containerRef.current,
      renderer: "svg",
      loop,
      autoplay,
      path: src,
    });

    // Cleanup on unmount
    return () => {
      if (animationRef.current) {
        animationRef.current.destroy();
      }
    };
  }, [src, loop, autoplay]);

  return <div ref={containerRef} className={className} style={style} />;
};

export default LottieAnimation;










