// Sandbox entry for the Pisa diorama (composition "Diorama"): same component as the main composition.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { PisaShort, PISA_FRAMES } from "./Pisa";

const Root: React.FC = () => <Composition id="Diorama" component={PisaShort} durationInFrames={PISA_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(Root);
