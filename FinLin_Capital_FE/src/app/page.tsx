"use client";

import LandingPage from "@/components/LandingPage/LandingPage";
import FinlixHeroBanner from "@/components/LandingPage/FinlixHeroBanner/FinlixHeroBanner";
import ChooseYourFinlixChallenge from "@/components/LandingPage/ChooseYourFinlixChallenge/ChooseYourFinlixChallenge";
import WhatFinlixOffers from "@/components/LandingPage/WhatFinlixOffers/WhatFinlixOffers";
// import OurVision from "@/components/LandingPage/OurVision/OurVision";
// import OurPromise from "@/components/LandingPage/OurPromise/OurPromise";
// import StrategicSolutions from "@/components/LandingPage/StrategicSolutions/StrategicSolutions";

export default function Home() {
  return (
    <section>
      <LandingPage />
      <FinlixHeroBanner />
      <ChooseYourFinlixChallenge />
      <WhatFinlixOffers />
      {/* <OurVision />
      <StrategicSolutions />
      <OurPromise /> */}
    </section>
  );
}
