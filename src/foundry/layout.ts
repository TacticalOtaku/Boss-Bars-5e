import { MODULE_ID } from "../constants";
import { clientPreferences } from "./client-layout";
import { liveFoundryEnv, type FoundryEnv } from "./env";
import {
  DEFAULT_LAYOUT,
  effectiveLayout,
  readLayout,
  readOverride,
  type Layout,
  type LayoutOverride,
} from "../core/layout";

export function worldLayout(env: Pick<FoundryEnv, "game"> = liveFoundryEnv()): Layout {
  const read = readLayout(env.game.settings.get(MODULE_ID, "layout"));
  return read.status === "ok" ? read.value : DEFAULT_LAYOUT;
}

export function sceneOverride(scene: SceneDocument | null | undefined): LayoutOverride {
  return readOverride(scene?.flags[MODULE_ID]?.layout);
}

/** Unsaved local preferences while the panel is open, affecting only this client. */
let draft: Layout | null = null;

export function setLayoutDraft(layout: Layout | null): void {
  draft = layout;
}

export function currentLayout(
  scene: SceneDocument | null | undefined,
  env: Pick<FoundryEnv, "game"> = liveFoundryEnv(),
): Layout {
  return draft ?? clientPreferences(env) ?? effectiveLayout(worldLayout(env), sceneOverride(scene));
}
