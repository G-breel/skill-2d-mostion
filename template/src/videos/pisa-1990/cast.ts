// Cast cards for the Pisa short: the engineer (white shirt, round glasses), the Pisan official (dark suit, tricolour
// sash, moustache), and tourists (plain cards, cameras round the neck). Paper cutout edges come from Card itself.
import * as THREE from "three";
import { Card } from "./chars";
import type { Outfit } from "./toon";

export const ENGINEER: Outfit = {
  jacket: "#eef2f4", pants: "#3f4a58", boots: "#2b2b2f", hat: null, hair: "#4a4038", hairTop: 0.34,
  glasses: true, skin: "#ffffff", build: "adult", belt: null, buttons: "#c9d2d8",
};

export const MAYOR: Outfit = {
  jacket: "#2f3b4c", pants: "#242a33", boots: "#17181b", hat: null, hair: "#d8d4cc", hairTop: 0.3,
  moustache: "#6d6a63", sash: "#2f7a46", skin: "#ffffff", build: "stout", belt: null, buttons: "#d9c26a",
  tie: "#8e2f2f", watch: true,
};

export const TOURIST: Outfit = {
  jacket: "#c96a4a", pants: "#4b5a6b", boots: "#2b2b2f", hat: "mop", band: "#f0e6d2", hair: "#6b4424",
  skin: "#ffffff", build: "adult", belt: null, buttons: "#efe3cd",
};

export type Cast = {
  eng: Card; mayor: Card; crowd: Card[]; experts: Card[]; touristA: Card; touristB: Card;
};

export const makeCast = (parent: THREE.Object3D): Cast => ({
  eng: new Card(parent, ENGINEER, "quilt"),
  mayor: new Card(parent, MAYOR, "studs"),
  crowd: ["#c96a4a", "#4a6f9c", "#b7a05a", "#7b5b8e", "#4f8a6b"].map(
    (jacket) => new Card(parent, { ...TOURIST, jacket }, "quilt"),
  ),
  experts: [0, 1, 2, 3, 4, 5].map((i) => new Card(parent, i % 2 ? MAYOR : ENGINEER, "studs")),
  touristA: new Card(parent, TOURIST, "quilt"),
  touristB: new Card(parent, TOURIST, "quilt"),
});
