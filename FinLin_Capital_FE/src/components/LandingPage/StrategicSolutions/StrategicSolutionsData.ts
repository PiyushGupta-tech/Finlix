import {
  RocketLaunchIcon,
  ShieldCheckIcon,
  ArrowTrendingUpIcon,
  AcademicCapIcon,
  SparklesIcon,
  WalletIcon,
} from "@heroicons/react/20/solid";
import type { ComponentType } from "react";

type StrategicSolutionType = {
  Icon: ComponentType<{ className?: string }>;
  headingText: string;
  mainText: string;
  accent: string;
};

export const STRATEGIC_SOLUTIONS_DATA: StrategicSolutionType[] = [
  {
    Icon: RocketLaunchIcon,
    accent: "Fast Funding",
    headingText: "Accelerated Funding Tracks",
    mainText:
      "Clear both evaluation phases and scale capital allocations up to ₹1 crore. Traders keep 80% of the profits once funded.",
  },
  {
    Icon: ShieldCheckIcon,
    accent: "Risk Free",
    headingText: "Zero Personal Capital At Risk",
    mainText:
      "Every trader begins in our simulated environment, mirroring live markets without touching personal savings or risking losses.",
  },
  {
    Icon: ArrowTrendingUpIcon,
    accent: "Growth",
    headingText: "Dynamic Scaling Policies",
    mainText:
      "Deliver consistent performance and unlock tiered portfolio growth, with automatic leverage boosts as you progress.",
  },
  {
    Icon: AcademicCapIcon,
    accent: "Academy",
    headingText: "Playbook & Live Coaching Calls",
    mainText:
      "Weekly briefings, trade recaps, and institutional-grade playbooks ensure you always know what’s next in your plan.",
  },
  {
    Icon: SparklesIcon,
    accent: "Automation",
    headingText: "Institutional Tooling Included",
    mainText:
      "Access dashboards, risk engines, and trade journaling so you can refine your edge and react faster than the market.",
  },
  {
    Icon: WalletIcon,
    accent: "Payouts",
    headingText: "Swift Withdrawals & Support",
    mainText:
      "Bi-weekly payout windows, 24x5 desk, and community accountability keep you focused on execution instead of logistics.",
  },
];
