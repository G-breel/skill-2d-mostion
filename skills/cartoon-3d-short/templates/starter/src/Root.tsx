import React from "react";
import { Composition } from "remotion";
import { CourtTest, COURT_FRAMES } from "./videos/short/Court";

export const Root: React.FC = () => (
  <>
    <Composition
      id="Short"
      component={CourtTest}
      durationInFrames={COURT_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
