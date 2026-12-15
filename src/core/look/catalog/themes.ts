import type { Category } from "../schema";

/** A theme's values per styled category; what it leaves out keeps the "Classic RPG" default. */
export type ThemeValues = { [C in Category]?: Record<string, unknown> };

export interface ThemeSpec {
  id: string;
  name: string;
  /** Bar and card layout ids (catalog/layouts.ts). */
  layouts: [string, string];
  /** Archetype ids (catalog/archetypes.ts) for appearance and exit, the HP change effect and statuses. */
  styles: [motion: string, hpEffect: string, statuses: string];
  values: ThemeValues;
}

type Values = Record<string, unknown>;

/**
 * A theme from its accent colour: the frame, title, portrait border, mini-bars and sparks take the accent unless
 * the theme says otherwise, so each entry below only states what makes it itself.
 */
function themed(
  accent: string,
  values: {
    font: Values;
    fill: Values;
    frame?: Values;
    portrait?: Values;
    miniBars?: Values;
  },
): ThemeValues {
  return {
    font: { spacing: 0.02, titleColor: accent, glowColor: accent, ...values.font },
    frame: { corners: "none", color: accent, glowColor: accent, ...values.frame },
    fill: { shine: false, ...values.fill },
    portrait: { borderColor: accent, glowColor: accent, ...values.portrait },
    miniBars: { color: accent, ...values.miniBars },
  };
}

/** The themes (spec §9, ticket #9); ids classic, frost and neon never change. Names are literal i18n keys. */
export const THEMES: ThemeSpec[] = [
  {
    id: "classic",
    name: "BB5E.Look.Theme.Classic",
    layouts: ["a", "a"],
    styles: ["classic", "classic", "classic"],
    values: {},
  },
  {
    id: "bb5e-aurora",
    name: "BB5E.Look.Theme.Aurora",
    layouts: ["bare", "top"],
    styles: ["haunting", "serene", "orbs"],
    values: themed("#8af5d9", {
      font: { family: "prata", caps: false, spacing: 0.035, color: "#f3fffb", color2: "#acf8ee", glow: 0.2 },
      frame: { style: "double", width: 0.0625, glow: 0.32, corners: "filigree" },
      fill: {
        type: "aurora",
        colors: ["#112044", "#413fa3", "#398abb", "#5bf8c3", "#ecffff"],
        empty: "#080c21",
        shieldColor: "#cec0ff",
        motes: "sparkles",
        edgeGlow: true,
        shine: false,
      },
      portrait: { shape: "diamond", borderWidth: 0.125, glow: 0.4 },
      miniBars: { color2: "#7869ec", pip: "dot", height: 0.35 },
    }),
  },
  {
    id: "bb5e-eclipse",
    name: "BB5E.Look.Theme.Eclipse",
    layouts: ["crown", "tile"],
    styles: ["majestic", "heavy", "diamond"],
    values: themed("#ffb673", {
      font: {
        family: "playfair-display-sc",
        nameSize: 1.3,
        spacing: 0.055,
        color: "#fff5d5",
        color2: "#ffac65",
        glow: 0.18,
      },
      frame: { style: "inset", color: "#c98852", width: 0.1875, glow: 0.52, corners: "spikes" },
      fill: {
        type: "solar",
        colors: ["#200918", "#822232", "#ed542a", "#ffbd60", "#fff1ae"],
        empty: "#160819",
        shieldColor: "#97b2ff",
        motes: "embers",
        edgeGlow: true,
        shine: false,
      },
      portrait: { shape: "circle", glow: 0.75, borderWidth: 0.125, tint: "darken" },
      miniBars: { bar: "ring", color2: "#d94431", empty: "#240c15" },
    }),
  },
  {
    id: "bb5e-archive",
    name: "BB5E.Look.Theme.Archive",
    layouts: ["a", "row"],
    styles: ["quiet", "quiet", "grid"],
    values: themed("#e8c68a", {
      font: {
        family: "onest",
        caps: false,
        nameSize: 1.25,
        spacing: 0,
        color: "#f3f1ec",
        titleColor: "#dfd9cf",
      },
      frame: { style: "inset", width: 0.0625, corners: "none", color: "#807868" },
      fill: {
        type: "gradient",
        colors: ["#ffc8a7", "#db655e", "#9a3141"],
        empty: "#171b26",
        shieldColor: "#8ed5d2",
        segments: "every",
        segmentEvery: 25,
        shine: false,
      },
      portrait: { shape: "square", borderWidth: 0.125, shake: false },
      miniBars: { height: 0.3, pip: "dot", color2: "#dca46c", empty: "#12151d" },
    }),
  },
  {
    id: "ember",
    name: "BB5E.Look.Theme.Ember",
    layouts: ["a", "a"],
    styles: ["smoulder", "heavy", "classic"],
    values: themed("#ff9a3c", {
      font: {
        family: "yeseva-one",
        nameSize: 1.25,
        caps: false,
        color: "#fff3da",
        color2: "#ffc476",
        glow: 0.18,
      },
      frame: { style: "classic", corners: "spikes", glow: 0.35, color: "#c4561c" },
      fill: {
        type: "flame",
        colors: ["#260b19", "#bb2e17", "#ff8334", "#ffe08a"],
        empty: "#1a0703",
        edgeGlow: true,
      },
      portrait: { shape: "shield", tint: "red" },
      miniBars: { color2: "#c2410c", empty: "#1a0703" },
    }),
  },
  {
    id: "frost",
    name: "BB5E.Look.Theme.Frost",
    layouts: ["medallion", "top"],
    styles: ["smoulder", "brittle", "round"],
    values: {
      font: {
        family: "philosopher",
        nameSize: 1.35,
        caps: false,
        spacing: 0.02,
        color: "#e6f4ff",
        color2: "#b1e3ff",
        titleColor: "#9fd4ff",
        glow: 0.4,
        glowColor: "#7fc8ff",
      },
      frame: { style: "double", color: "#9fd4ff", glow: 0.3, glowColor: "#7fc8ff", corners: "studs" },
      fill: {
        type: "ice",
        colors: ["#dff6ff", "#88e4fa", "#4897ce", "#243d85"],
        empty: "#0b1a2a",
        shieldColor: "#ffffff",
        shine: true,
        edgeGlow: true,
        motes: "sparkles",
      },
      portrait: { shape: "hexagon", borderColor: "#9fd4ff", glow: 0.3, glowColor: "#7fc8ff", tint: "darken" },
      miniBars: {
        bar: "ring",
        pip: "dot",
        color: "#bfe6ff",
        color2: "#5fb6ec",
        empty: "#0b1a2a",
        height: 0.45,
      },
    },
  },
  {
    id: "storm",
    name: "BB5E.Look.Theme.Storm",
    layouts: ["under", "a"],
    styles: ["swift", "snappy", "diamond"],
    values: themed("#8fd3ff", {
      font: { family: "jura", nameSize: 1.35, spacing: 0.055, color: "#eef7ff", glow: 0.22 },
      frame: { style: "double", color: "#6f86a8", glow: 0.45 },
      fill: {
        type: "energy",
        colors: ["#0e1636", "#39319b", "#489dff", "#d6efff"],
        empty: "#050a16",
        edgeGlow: true,
      },
      portrait: { shape: "diamond", borderColor: "#6f86a8", glow: 0.45 },
      miniBars: { pip: "diamond", color2: "#1c3a78", empty: "#050a16" },
    }),
  },
  {
    id: "undead",
    name: "BB5E.Look.Theme.Undead",
    layouts: ["right", "a"],
    styles: ["haunting", "eerie", "classic"],
    values: themed("#9fd12a", {
      font: { family: "shafarik", nameSize: 1.45, caps: false, color: "#e3ead0", glow: 0.35, shadow: true },
      frame: { style: "classic", corners: "spikes", color: "#b8ad8c", glow: 0.3 },
      fill: {
        type: "liquid",
        colors: ["#142117", "#34632c", "#8dbb1f", "#e7f585"],
        empty: "#0a0d06",
        edgeGlow: true,
      },
      portrait: { shape: "shield", borderColor: "#b8ad8c", tint: "darken" },
      miniBars: { color2: "#3b5a12", empty: "#0a0d06" },
    }),
  },
  {
    id: "abyss",
    name: "BB5E.Look.Theme.Abyss",
    layouts: ["bare", "top"],
    styles: ["haunting", "eerie", "plain"],
    values: themed("#8a6bff", {
      font: { family: "oranienbaum", nameSize: 1.4, spacing: 0.05, color: "#ece6ff", glow: 0.32 },
      frame: { style: "none", glow: 0.7 },
      fill: {
        type: "void",
        colors: ["#05020f", "#211655", "#7643cd", "#e2b9ff"],
        empty: "#020007",
        edgeGlow: true,
      },
      portrait: { shape: "circle", glow: 0.6 },
      miniBars: { bar: "ring", pip: "dot", empty: "#020007" },
    }),
  },
  {
    id: "celestial",
    name: "BB5E.Look.Theme.Celestial",
    layouts: ["crown", "top"],
    styles: ["majestic", "serene", "orbs"],
    values: themed("#ffe7a3", {
      font: {
        family: "cormorant-unicase",
        nameSize: 1.4,
        bold: true,
        spacing: 0.08,
        color: "#fffaf0",
        glow: 0.6,
      },
      frame: { style: "double", corners: "filigree", glow: 0.5, color: "#f5d78a" },
      fill: {
        type: "gradient",
        colors: ["#fffadc", "#f4d189", "#c98f42", "#8a5631"],
        empty: "#2a2416",
        shine: true,
        edgeGlow: true,
        motes: "sparkles",
      },
      portrait: { shape: "circle", glow: 0.7 },
      miniBars: { color2: "#a8822f", empty: "#2a2416" },
    }),
  },
  {
    id: "sylvan",
    name: "BB5E.Look.Theme.Sylvan",
    layouts: ["a", "a"],
    styles: ["haunting", "serene", "round"],
    values: themed("#b8e86a", {
      font: { family: "kurale", nameSize: 1.35, caps: false, color: "#eef6dc", glow: 0.3 },
      frame: { style: "classic", corners: "filigree", color: "#8a6a3a", glow: 0.25 },
      fill: {
        type: "gradient",
        colors: ["#d8f0a8", "#87ca73", "#31794a", "#19403a"],
        empty: "#0e1a09",
        shine: true,
        edgeGlow: true,
        motes: "fireflies",
      },
      portrait: { shape: "circle", borderColor: "#8a6a3a" },
      miniBars: { pip: "dot", color2: "#4f7d2a", empty: "#0e1a09" },
    }),
  },
  {
    id: "dragon",
    name: "BB5E.Look.Theme.Dragon",
    layouts: ["medallion", "a"],
    styles: ["smoulder", "heavy", "diamond"],
    values: themed("#f0b24a", {
      font: {
        family: "alegreya-sc",
        nameSize: 1.45,
        bold: true,
        color: "#f6e3b4",
        glow: 0.35,
        glowColor: "#ff9a3c",
      },
      frame: {
        style: "double",
        corners: "spikes",
        width: 0.1875,
        color: "#8c5a1a",
        glow: 0.3,
        glowColor: "#ff7a2a",
      },
      fill: {
        type: "gradient",
        colors: ["#fdbe70", "#dc592a", "#8e231a", "#3d1017"],
        empty: "#170704",
        edgeGlow: true,
        pattern: "scales",
        motes: "embers",
      },
      portrait: {
        shape: "shield",
        borderWidth: 0.25,
        borderColor: "#8c5a1a",
        glow: 0.3,
        glowColor: "#ff7a2a",
      },
      miniBars: { pip: "diamond", color2: "#7a1d0c", empty: "#170704" },
    }),
  },
  {
    id: "deep",
    name: "BB5E.Look.Theme.Deep",
    layouts: ["inside", "a"],
    styles: ["haunting", "eerie", "orbs"],
    values: themed("#3fd0c9", {
      font: { family: "viaoda-libre", nameSize: 1.3, caps: false, color: "#dcfbf8", glow: 0.18 },
      frame: { style: "inset", color: "#2c7f80", glow: 0.35 },
      fill: {
        type: "liquid",
        colors: ["#040d25", "#0a3f6b", "#128c9a", "#74e8c9"],
        empty: "#00080f",
        shine: true,
      },
      portrait: { shape: "circle", borderColor: "#2c7f80", tint: "darken" },
      miniBars: { bar: "ring", pip: "dot", color2: "#0b4f6c", empty: "#00080f" },
    }),
  },
  {
    id: "rune",
    name: "BB5E.Look.Theme.Rune",
    layouts: ["right", "row"],
    styles: ["smoulder", "classic", "grid"],
    values: themed("#5fe0d0", {
      font: { family: "tektur", nameSize: 1.35, bold: true, spacing: 0.055, color: "#edfef9", glow: 0.2 },
      frame: { style: "inset", corners: "studs", color: "#7c8885", glow: 0.25 },
      fill: {
        type: "gradient",
        colors: ["#496462", "#213633", "#11191e"],
        empty: "#0a100f",
        segments: "phases",
        pattern: "runes",
      },
      portrait: { shape: "hexagon", borderColor: "#7c8885", glow: 0.35 },
      miniBars: { pip: "diamond", color2: "#14504a", empty: "#0a100f" },
    }),
  },
  {
    id: "neon",
    name: "BB5E.Look.Theme.Neon",
    layouts: ["cinema", "tile"],
    styles: ["chronicle", "snappy", "diamond"],
    values: {
      font: {
        family: "russo-one",
        nameSize: 1.35,
        spacing: 0.065,
        color: "#ffffff",
        titleColor: "#ff4fd8",
        glow: 0.6,
        glowColor: "#00e5ff",
        shadow: true,
      },
      frame: { style: "none", width: 0.0625, color: "#00e5ff", glow: 0.8, glowColor: "#00e5ff" },
      fill: {
        type: "energy",
        colors: ["#fa4aaa", "#8040ff", "#25f0ff"],
        empty: "#07021a",
        shieldColor: "#f5ff7a",
        segments: "every",
        segmentEvery: 10,
        edgeGlow: true,
      },
      portrait: { shape: "notch", borderWidth: 0, glow: 0.4, glowColor: "#ff2bd6", tint: "red" },
      miniBars: { pip: "dot", color: "#00e5ff", color2: "", empty: "#07021a", height: 0.3 },
    },
  },
  {
    id: "parchment",
    name: "BB5E.Look.Theme.Parchment",
    layouts: ["right", "row"],
    styles: ["chronicle", "quiet", "classic"],
    values: themed("#5a3a1e", {
      font: {
        family: "forum",
        nameSize: 1.5,
        caps: false,
        bold: false,
        // Light ink: the HUD sits on dark scenes, where brown ink on brown would vanish.
        color: "#f3e6c8",
        titleColor: "#d9b98a",
        shadow: true,
      },
      frame: { style: "classic", color: "#7a4e2a" },
      fill: {
        type: "gradient",
        colors: ["#1d1822", "#342029", "#5f352b"],
        empty: "#e8d9b5",
        shieldColor: "#3c6e9e",
        pattern: "ink",
      },
      portrait: { shape: "square", tint: "none" },
      miniBars: { color2: "#8c5c30", empty: "#e8d9b5", label: true },
    }),
  },
  {
    id: "minimal",
    name: "BB5E.Look.Theme.Minimal",
    layouts: ["minimal", "row"],
    styles: ["quiet", "quiet", "bare"],
    values: themed("#ffffff", {
      font: {
        family: "unbounded",
        nameSize: 1.1,
        bold: false,
        caps: true,
        spacing: 0.055,
        color: "#ffffff",
        titleColor: "#bbbbbb",
        shadow: true,
      },
      frame: { style: "none", portraitFrame: false },
      fill: { type: "solid", colors: ["#e6f3f4"], empty: "#2a2a2a", shieldColor: "#9ad0ff" },
      portrait: { shape: "circle", borderWidth: 0, glow: 0 },
      miniBars: { color2: "", empty: "#2a2a2a", height: 0.25, label: false },
    }),
  },
  {
    id: "nightmare",
    name: "BB5E.Look.Theme.Nightmare",
    layouts: ["cinema", "tile"],
    styles: ["haunting", "eerie", "plain"],
    values: themed("#ff1f4b", {
      font: { family: "rubik-wet-paint", nameSize: 1.3, caps: false, color: "#fcdfe8", glow: 0.24 },
      frame: { style: "double", color: "#4a0d1a", glow: 0.55 },
      fill: {
        type: "liquid",
        colors: ["#11021e", "#4b0734", "#99143f", "#ff5268"],
        empty: "#050002",
        edgeGlow: true,
      },
      portrait: { shape: "notch", tint: "red", glow: 0.5 },
      miniBars: { pip: "dot", color2: "#3d0010", empty: "#050002" },
    }),
  },
  {
    id: "royal",
    name: "BB5E.Look.Theme.Royal",
    layouts: ["a", "a"],
    styles: ["majestic", "serene", "round"],
    values: themed("#e6c35c", {
      font: {
        family: "bona-nova-sc",
        nameSize: 1.45,
        bold: true,
        spacing: 0.08,
        color: "#fff7e0",
        color2: "#e6c35c",
      },
      frame: { style: "double", corners: "filigree", width: 0.1875, glow: 0.3 },
      fill: {
        type: "gradient",
        colors: ["#ae7fda", "#772c9a", "#501561", "#220e39"],
        empty: "#120622",
        shine: true,
        pattern: "damask",
      },
      portrait: { shape: "shield", borderWidth: 0.25, glow: 0.25 },
      miniBars: { color2: "#3e1468", empty: "#120622" },
    }),
  },
  {
    id: "steel",
    name: "BB5E.Look.Theme.Steel",
    layouts: ["inside", "a"],
    styles: ["swift", "heavy", "classic"],
    values: themed("#c8ccd4", {
      font: {
        family: "exo-2",
        nameSize: 1.3,
        caps: true,
        spacing: 0.05,
        color: "#f2f4f7",
        shadow: true,
      },
      frame: {
        style: "double",
        corners: "studs",
        width: 0.1875,
        color: "#9aa1ab",
        glow: 0.15,
        glowColor: "#d0d6de",
      },
      fill: {
        type: "liquid",
        colors: ["#310918", "#70112b", "#c22c37", "#f95545"],
        empty: "#140303",
        shine: true,
      },
      portrait: { shape: "shield", borderWidth: 0.25, borderColor: "#9aa1ab" },
      miniBars: { pip: "diamond", color2: "#8a9099", empty: "#140303" },
    }),
  },
];
