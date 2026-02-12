"use client";

import LandingPage from "@/components/LandingPage/LandingPage";
import WhatFinlixOffers from "@/components/LandingPage/WhatFinlixOffers/WhatFinlixOffers";
// import OurVision from "@/components/LandingPage/OurVision/OurVision";
// import OurPromise from "@/components/LandingPage/OurPromise/OurPromise";
// import StrategicSolutions from "@/components/LandingPage/StrategicSolutions/StrategicSolutions";

export default function Home() {
  return (
    <section>
      <LandingPage />
      <WhatFinlixOffers />
      {/* <OurVision />
      <StrategicSolutions />
      <OurPromise /> */}
    </section>
  );
}
