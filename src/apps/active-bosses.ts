import { aggregate, hpFraction } from "../core/aggregate";
import { readHp } from "../integrations/dnd5e/actor";
import { formatNumbers } from "../ui/dom";
import { MODULE_ID } from "../constants";
import type { Instance } from "../core/instances";
import { phaseIndex, romanNumeral } from "../core/phases";
import { readProfile, type Profile, type ProfileKind } from "../core/profile";
import { writeOrNotify } from "../foundry/authority";
import { instanceFor, profileActorOf, sceneItems, type BossHud } from "../foundry/store";
import { mountHosted } from "./shared";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** The layout mode, which runs over the scene with its own panel. */
export interface PanelLinks {
  openLayout(): void;
  openProfile(actor: ActorDocument): void;
  fromSelection(): void;
}

interface Row {
  kind: ProfileKind;
  actorId: string;
  health: { text: string; percent: number; low: boolean } | null;
  hidden: boolean;
  /** Any of the subject's tokens: "show" picks the binding from the profile's display mode. */
  tokenId: string;
  instanceId: string | null;
  name: string;
  count: number;
  img: string;
  order: number;
  /** Shown rows only: manual counters and the boss's custom statuses. */
  counters: { barId: string; label: string; value: number; max: number }[];
  customs: { id: string; name: string; img: string; active: boolean }[];
  /** A shown boss with phases: pick one (GM only, like the whole panel). */
  phases: { id: string; label: string; selected: boolean }[];
  /** The form waits for a token: "Bind selected token". */
  waiting: boolean;
  /** A shown boss can say a profile quote or the GM's own line. */
  canSay: boolean;
  quotes: { id: string; label: string }[];
}

function rowOf(
  profile: Profile,
  actor: ActorDocument,
  instance: Instance | undefined,
  name: string,
  tokens: TokenDocument[],
): Row {
  // Only the GM panel receives these numbers. Use the same linked-actor rules as the HUD.
  const total = aggregate(
    tokens.map((token) => ({
      tokenId: token.id,
      linked: token.actorLink,
      hidden: token.hidden,
      defeated: false,
      hp: token.actor ? readHp(token.actor) : null,
    })),
    true,
  );
  const hp = total?.hp;
  const fraction = hp ? hpFraction(hp) : null;
  const counters = instance
    ? profile.miniBars.flatMap(({ id, label, source }) =>
        source.type === "counter"
          ? [
              {
                barId: id,
                label,
                value: Math.min(source.max, instance.counters?.[id] ?? source.max),
                max: source.max,
              },
            ]
          : [],
      )
    : [];
  const customs =
    instance && profile.kind === "boss"
      ? profile.statuses.custom.map((status) => ({
          id: status.id,
          name: status.name,
          img: status.img,
          active: Boolean(instance.customStatuses?.includes(status.id)),
        }))
      : [];
  const phases = instance && profile.kind === "boss" ? profile.phases : [];
  const current = phaseIndex(phases, instance?.phase);
  return {
    kind: profile.kind,
    actorId: actor.id,
    tokenId: tokens[0]?.id ?? "",
    hidden: total?.hidden ?? false,
    health:
      hp && fraction !== null
        ? {
            text: formatNumbers({ value: hp.value, max: hp.effectiveMax, temp: hp.temp }),
            percent: fraction * 100,
            low: fraction <= 0.25,
          }
        : null,
    instanceId: instance?.id ?? null,
    name: profile.playerName ? `${name} (${profile.playerName})` : name,
    count: tokens.length,
    img: profile.portrait ?? actor.img,
    order: instance?.order ?? Number.POSITIVE_INFINITY,
    counters,
    customs,
    phases: phases.map((phase, index) => ({
      id: phase.id,
      label: phase.label || game.i18n.format("BB5E.Phase.Default", { n: romanNumeral(index + 1) }),
      selected: index === current,
    })),
    waiting: Boolean(instance?.phase?.waiting),
    canSay: Boolean(instance) && profile.kind === "boss",
    quotes:
      instance && profile.kind === "boss"
        ? profile.quotes.map((quote) => ({ id: quote.id, label: quote.texts[0]?.slice(0, 48) ?? quote.id }))
        : [],
  };
}

/**
 * Shown bars and cards first, in show order (a form's bar stays under its boss, even on another actor's token or
 * while it waits with no token at all), then the other tokens whose actor has a profile: one row per token, or one
 * per actor (×N) in that mode.
 */
function sceneRows(scene: SceneDocument): Row[] {
  const items = sceneItems(scene);
  const rows: Row[] = [];
  const byActor = new Map<string, TokenDocument[]>();
  const profiles = new Map<string, Profile | null>();
  const profileOf = (actor: ActorDocument) => {
    if (!profiles.has(actor.id)) {
      const read = readProfile(actor.flags[MODULE_ID]?.profile);
      profiles.set(actor.id, read.status === "ok" ? read.value : null);
    }
    return profiles.get(actor.id);
  };
  for (const token of scene.tokens.values()) {
    if (!token.actorId) continue;
    const group = byActor.get(token.actorId) ?? [];
    group.push(token);
    byActor.set(token.actorId, group);
  }
  for (const item of items) {
    const actor = profileActorOf(scene, item);
    const profile = actor && profileOf(actor);
    if (!actor || !profile) continue;
    const token = item.tokenId ? scene.tokens.get(item.tokenId) : undefined;
    const tokens = item.tokenId ? (token ? [token] : []) : (byActor.get(item.actorId ?? "") ?? []);
    const name = item.source ? actor.prototypeToken?.name || actor.name : token?.name || actor.name;
    rows.push(rowOf(profile, actor, item, name, tokens));
  }
  const sources = new Set(items.flatMap((item) => (item.source ? [item.source] : [])));
  const hidden: Row[] = [];
  for (const [id, tokens] of byActor) {
    const actor = tokens[0]?.baseActor;
    if (!actor || sources.has(id)) continue;
    const profile = profileOf(actor);
    if (!profile) continue;
    const available = tokens.filter((token) => !instanceFor(items, token));
    if (!available.length) continue;
    if (profile.displayMode === "actor") hidden.push(rowOf(profile, actor, undefined, actor.name, available));
    else for (const token of available) hidden.push(rowOf(profile, actor, undefined, token.name, [token]));
  }
  rows.sort((a, b) => a.order - b.order);
  return [...rows, ...hidden.sort((a, b) => a.name.localeCompare(b.name))];
}

function panelData() {
  const scene = canvas?.scene;
  return { id: scene?.id, name: scene?.name, rows: scene ? sceneRows(scene) : [] };
}

/** "Active bosses": show or hide each boss and elite of the viewed scene, or all of them. */
class ActiveBosses extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "bb5e-active-bosses",
    classes: ["bb5e-app", "bb5e-hosted"],
    window: { frame: false, positioned: false },
    actions: {
      editProfile: ActiveBosses.#onEditProfile,
      fromSelection(this: ActiveBosses) {
        this.#open.fromSelection();
      },
      onlyShown: ActiveBosses.#onOnlyShown,
      clearFilter: ActiveBosses.#onClearFilter,
      toggle: ActiveBosses.#onToggle,
      counter: ActiveBosses.#onCounter,
      toggleStatus: ActiveBosses.#onToggleStatus,
      setPhase: ActiveBosses.#onSetPhase,
      bindToken: ActiveBosses.#onBindToken,
      sayQuote: ActiveBosses.#onSayQuote,
      sayText: ActiveBosses.#onSayText,
      hideAll: ActiveBosses.#onHideAll,
      openLayout: ActiveBosses.#onOpenLayout,
    },
  };

  static PARTS = {
    main: {
      template: `modules/${MODULE_ID}/templates/active-bosses.hbs`,
      // Partials must be preloaded to be usable by name.
      templates: [`modules/${MODULE_ID}/templates/panel-row.hbs`],
    },
  };

  #query = "";
  #onlyShown = false;
  readonly #hud: BossHud;
  readonly #open: PanelLinks;
  #unsubscribe: (() => void) | null = null;

  constructor(
    readonly slot: HTMLElement,
    hud: BossHud,
    open: PanelLinks,
  ) {
    super();
    this.#hud = hud;
    this.#open = open;
  }

  /** Drawn inside the hub (stage 13): the element goes into the hub's slot, not the page. */
  override async _insertElement(element: HTMLElement) {
    mountHosted(this.slot, element);
  }

  #pending: ReturnType<typeof panelData> | null = null;
  #stamp = "";

  override async _prepareContext(options: Record<string, unknown>) {
    const data = this.#pending ?? panelData();
    this.#pending = null;
    this.#stamp = JSON.stringify(data);
    const rows = data.rows.map((row) => ({ ...row, many: row.count > 1 }));
    return {
      ...(await super._prepareContext(options)),
      hasScene: Boolean(data.id),
      sceneName: data.name,
      query: this.#query,
      onlyShown: this.#onlyShown,
      shown: rows.filter((row) => row.instanceId).length,
      total: rows.length,
      bosses: rows.filter((row) => row.kind === "boss"),
      elites: rows.filter((row) => row.kind === "elite"),
      anyRows: rows.length > 0,
      anyShown: rows.some((row) => row.instanceId),
    };
  }

  /** Keep typed lines and selected quotes when HP or scene data changes. */
  #drafts = new Map<string, string>();
  #picked = new Map<string, string>();

  override async _preRender(context: Record<string, unknown>, options: Record<string, unknown>) {
    await super._preRender(context, options);
    for (const row of this.element?.querySelectorAll<HTMLElement>("[data-instance-id]") ?? []) {
      const id = row.dataset.instanceId ?? "";
      const text = row.querySelector<HTMLInputElement>("[data-say-text]");
      const quote = row.querySelector<HTMLSelectElement>("[data-say-quote]");
      if (text) this.#drafts.set(id, text.value);
      if (quote) this.#picked.set(id, quote.value);
    }
  }

  override async _onRender(context: Record<string, unknown>, options: Record<string, unknown>) {
    await super._onRender(context, options);
    this.#filter();
    for (const row of this.element.querySelectorAll<HTMLElement>("[data-instance-id]")) {
      const id = row.dataset.instanceId ?? "";
      const text = row.querySelector<HTMLInputElement>("[data-say-text]");
      const quote = row.querySelector<HTMLSelectElement>("[data-say-quote]");
      if (text) text.value = this.#drafts.get(id) ?? "";
      const picked = this.#picked.get(id);
      // A quote removed from the profile meanwhile leaves the first one picked.
      if (quote && picked && [...quote.options].some((option) => option.value === picked))
        quote.value = picked;
    }
  }

  override async _onFirstRender(context: Record<string, unknown>, options: Record<string, unknown>) {
    await super._onFirstRender(context, options);
    this.element.addEventListener("input", (event) => {
      const field = event.target as HTMLInputElement;
      if (field.name !== "sceneSearch") return;
      this.#query = field.value;
      this.#filter();
    });
    this.#unsubscribe = this.#hud.subscribe(() => {
      // Combat ticks and unrelated document updates should leave the form and focus intact.
      const next = panelData();
      if (this.#pending) this.#pending = next;
      else if (JSON.stringify(next) !== this.#stamp) {
        this.#pending = next;
        void this.render();
      }
    });
  }

  override _onClose(options: Record<string, unknown>) {
    super._onClose(options);
    this.#unsubscribe?.();
    this.#unsubscribe = null;
  }

  #filter() {
    const query = this.#query.trim().toLocaleLowerCase();
    let matches = 0;
    for (const group of this.element.querySelectorAll<HTMLElement>("[data-roster]")) {
      let count = 0;
      for (const row of group.querySelectorAll<HTMLElement>("[data-token-id]")) {
        row.hidden =
          (this.#onlyShown && !row.dataset.instanceId) ||
          !(row.dataset.name ?? "").toLocaleLowerCase().includes(query);
        if (!row.hidden) count++;
      }
      group.hidden = !count;
      matches += count;
    }
    const empty = this.element.querySelector<HTMLElement>("[data-no-results]");
    if (empty) empty.hidden = matches > 0;
  }

  static #onOnlyShown(this: ActiveBosses, _event: Event, target: HTMLElement) {
    this.#onlyShown = !this.#onlyShown;
    target.setAttribute("aria-pressed", String(this.#onlyShown));
    this.#filter();
  }

  static #onClearFilter(this: ActiveBosses) {
    this.#query = "";
    this.#onlyShown = false;
    const field = this.element.querySelector<HTMLInputElement>('[name="sceneSearch"]');
    if (field) {
      field.value = "";
      field.focus();
    }
    this.element.querySelector('[data-action="onlyShown"]')?.setAttribute("aria-pressed", "false");
    this.#filter();
  }

  static #onEditProfile(this: ActiveBosses, _event: Event, target: HTMLElement) {
    const actor = game.actors.get(target.dataset.actorId ?? "");
    if (actor) this.#open.openProfile(actor);
  }

  static async #onToggle(this: ActiveBosses, _event: Event, target: HTMLElement) {
    const scene = canvas?.scene;
    const { tokenId, instanceId } = target.closest<HTMLElement>("[data-token-id]")?.dataset ?? {};
    if (!scene) return;
    // A waiting form may have no token left: hiding goes by the instance.
    if (instanceId) await writeOrNotify({ type: "hide", sceneId: scene.id, instanceId });
    else if (tokenId) await writeOrNotify({ type: "show", sceneId: scene.id, tokenId });
  }

  static async #onCounter(this: ActiveBosses, _event: Event, target: HTMLElement) {
    const scene = canvas?.scene;
    const instanceId = target.closest<HTMLElement>("[data-instance-id]")?.dataset.instanceId;
    const counter = target.closest<HTMLElement>("[data-bar-id]");
    const { barId, value, max } = counter?.dataset ?? {};
    if (!scene || !instanceId || !barId) return;
    const next = Math.min(Number(max), Math.max(0, Number(value) + Number(target.dataset.delta)));
    if (next !== Number(value))
      await writeOrNotify({ type: "setCounter", sceneId: scene.id, instanceId, barId, value: next });
  }

  static async #onToggleStatus(this: ActiveBosses, _event: Event, target: HTMLElement) {
    const scene = canvas?.scene;
    const instanceId = target.closest<HTMLElement>("[data-instance-id]")?.dataset.instanceId;
    const statusId = target.dataset.statusId;
    if (!scene || !instanceId || !statusId) return;
    const active = target.getAttribute("aria-pressed") !== "true";
    await writeOrNotify({ type: "toggleStatus", sceneId: scene.id, instanceId, statusId, active });
  }

  static async #onSetPhase(this: ActiveBosses, _event: Event, target: HTMLElement) {
    const scene = canvas?.scene;
    const instanceId = target.closest<HTMLElement>("[data-instance-id]")?.dataset.instanceId;
    const phaseId = target.dataset.phaseId;
    if (scene && instanceId && phaseId)
      await writeOrNotify({ type: "setPhase", sceneId: scene.id, instanceId, phaseId });
  }

  /** The one token this GM has selected on the scene becomes the waiting form's token. */
  static async #onBindToken(this: ActiveBosses, _event: Event, target: HTMLElement) {
    const scene = canvas?.scene;
    const instanceId = target.closest<HTMLElement>("[data-instance-id]")?.dataset.instanceId;
    const selected = canvas?.tokens?.controlled ?? [];
    const token = selected.length === 1 ? selected[0]?.document : undefined;
    if (!scene || !instanceId) return;
    if (!token || token.parent?.id !== scene.id) {
      return ui.notifications.warn("BB5E.Panel.NoSelection", { localize: true });
    }
    await writeOrNotify({ type: "bindToken", sceneId: scene.id, instanceId, tokenId: token.id });
  }

  static async #onSayQuote(this: ActiveBosses, _event: Event, target: HTMLElement) {
    const scene = canvas?.scene;
    const row = target.closest<HTMLElement>("[data-instance-id]");
    const quoteId = row?.querySelector<HTMLSelectElement>("[data-say-quote]")?.value;
    const instanceId = row?.dataset.instanceId;
    if (scene && instanceId && quoteId)
      await writeOrNotify({ type: "say", sceneId: scene.id, instanceId, quoteId });
  }

  static async #onSayText(this: ActiveBosses, _event: Event, target: HTMLElement) {
    const scene = canvas?.scene;
    const row = target.closest<HTMLElement>("[data-instance-id]");
    const input = row?.querySelector<HTMLInputElement>("[data-say-text]");
    const instanceId = row?.dataset.instanceId;
    const text = input?.value.trim() ?? "";
    if (!scene || !instanceId || !input || !text) return;
    if (await writeOrNotify({ type: "say", sceneId: scene.id, instanceId, text })) {
      this.#drafts.delete(instanceId);
      input.value = "";
    }
  }

  static async #onHideAll(this: ActiveBosses) {
    const scene = canvas?.scene;
    if (!scene) return;
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("BB5E.Panel.HideAll") },
      content: "<p>" + game.i18n.localize("BB5E.Panel.ConfirmHide") + "</p>",
    });
    if (confirmed && canvas?.scene === scene) await writeOrNotify({ type: "hideAll", sceneId: scene.id });
  }

  static async #onOpenLayout(this: ActiveBosses) {
    this.#open.openLayout();
  }
}

/** The hub's "On the scene" section. */
export function hostActiveBosses(slot: HTMLElement, hud: BossHud, open: PanelLinks): ApplicationV2Instance {
  return new ActiveBosses(slot, hud, open);
}
