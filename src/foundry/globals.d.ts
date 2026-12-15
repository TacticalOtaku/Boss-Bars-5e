/** The Foundry 14.371 surface this module touches, typed only as far as it is used. */
declare global {
  type FlagBag = Record<string, Record<string, unknown> | undefined>;

  interface FoundryCollection<T> extends Map<string, T> {
    contents: T[];
    find(predicate: (value: T) => boolean): T | undefined;
    filter(predicate: (value: T) => boolean): T[];
    some(predicate: (value: T) => boolean): boolean;
  }

  interface FlaggedDocument {
    id: string;
    flags: FlagBag;
    setFlag(scope: string, key: string, value: unknown): Promise<unknown>;
    unsetFlag(scope: string, key: string): Promise<unknown>;
  }

  interface ActorDocument extends FlaggedDocument {
    name: string;
    img: string;
    type: string;
    isToken: boolean;
    token: TokenDocument | null;
    prototypeToken?: { name: string };
    system: {
      attributes?: { hp?: Record<string, unknown> };
      resources?: Record<string, { value?: unknown; max?: unknown } | undefined>;
    };
    statuses: Set<string>;
    appliedEffects: EffectDocument[];
    items: FoundryCollection<ItemDocument>;
  }

  interface EffectDocument {
    id: string;
    name: string;
    img: string | null;
    description?: string;
    statuses: Set<string>;
    showIcon: number;
    isTemporary: boolean;
    flags: FlagBag;
    duration: { remaining?: number; label?: string };
  }

  interface ItemDocument {
    id: string;
    name: string;
    img: string;
    hasLimitedUses?: boolean;
    system: { uses?: { value?: unknown; max?: unknown } };
  }

  interface TokenDocument {
    id: string;
    name: string;
    hidden: boolean;
    actorId: string | null;
    actorLink: boolean;
    /** Top-left corner on the canvas, in pixels. */
    x: number;
    y: number;
    actor: ActorDocument | null;
    baseActor: ActorDocument | null;
    parent: SceneDocument | null;
  }

  interface SceneDocument extends FlaggedDocument {
    name: string;
    tokens: FoundryCollection<TokenDocument>;
  }

  interface CombatDocument {
    id: string;
    round: number;
    started: boolean;
    combatants: FoundryCollection<{ sceneId: string; tokenId: string; defeated: boolean }>;
    /** The round and turn before the last change (set before updateCombat fires). */
    previous?: { round?: number };
  }

  interface PlaylistSoundDocument {
    id: string;
    name: string;
    playing: boolean;
    pausedTime: number | null;
    /** Fade length (ms); null — the playlist's. */
    fade: number | null;
    parent: PlaylistDocument;
    /** This client's audio, when loaded. */
    sound?: { currentTime?: number } | null;
  }

  interface PlaylistDocument {
    id: string;
    name: string;
    playing: boolean;
    /** CONST.PLAYLIST_MODES: -1 soundboard, 0 sequential, 1 shuffle, 2 simultaneous. */
    mode: number;
    sounds: FoundryCollection<PlaylistSoundDocument>;
    /** Sound ids in playback order. */
    playbackOrder: string[];
    update(data: Record<string, unknown>): Promise<unknown>;
  }

  interface ChatMessageDocument {
    type: string;
    system?: { targets?: unknown };
    id: string;
    flags?: unknown;
    /** Evaluated rolls; a D20Roll answers isCritical, isFumble and total. */
    rolls?: { isCritical?: boolean; isFumble?: boolean; total?: number }[];
    speaker?: { scene?: string | null; token?: string | null; alias?: string };
  }

  interface UserDocument {
    id: string;
    isGM: boolean;
    isActiveGM: boolean;
    query(name: string, data: unknown, options?: { timeout?: number }): Promise<unknown>;
  }

  interface ApplicationV2Instance {
    element: HTMLElement;
    rendered: boolean;
    /** ApplicationV2.RENDER_STATES: a re-render is RENDERING, not RENDERED, until its HTML is replaced. */
    state: number;
    title: string;
    document?: ActorDocument;
    render(options?: boolean | Record<string, unknown>): Promise<this>;
    close(options?: Record<string, unknown>): Promise<this>;
    bringToFront(): void;
    changeTab(tab: string, group: string): void;
    _insertElement(element: HTMLElement, options?: Record<string, unknown>): Promise<void>;
    _prepareContext(options: Record<string, unknown>): Promise<Record<string, unknown>>;
    _preRender(context: Record<string, unknown>, options: Record<string, unknown>): Promise<void>;
    _onFirstRender(context: Record<string, unknown>, options: Record<string, unknown>): Promise<void>;
    _onRender(context: Record<string, unknown>, options: Record<string, unknown>): Promise<void>;
    _onClose(options: Record<string, unknown>): void;
  }

  const Hooks: {
    once(hook: string, callback: (...args: never[]) => void): number;
    on(hook: string, callback: (...args: never[]) => unknown): number;
    off(hook: string, id: number): void;
    /** Stops at the first callback returning false and returns false then. */
    call(hook: string, ...args: unknown[]): boolean;
    callAll(hook: string, ...args: unknown[]): boolean;
  };

  const game: {
    modules: Map<string, { active: boolean; version: string; api?: unknown }>;
    /** Module channel `module.<id>`: the server relays to the other clients and passes the sender's id. */
    socket: {
      on(event: string, callback: (data: unknown, senderId: string) => void): void;
      emit(event: string, data: unknown): void;
    };
    user: UserDocument;
    users: FoundryCollection<UserDocument> & { activeGM: UserDocument | null };
    /** `active`: the scene the players stand on. */
    scenes: FoundryCollection<SceneDocument> & { active?: SceneDocument | null };
    playlists: FoundryCollection<PlaylistDocument>;
    actors: FoundryCollection<ActorDocument>;
    combat?: {
      started: boolean;
      combatant: { sceneId: string; tokenId: string; visible: boolean } | null;
    } | null;
    combats: FoundryCollection<CombatDocument>;
    time?: { readonly serverTime: number };
    settings: {
      register(namespace: string, key: string, config: Record<string, unknown>): void;
      registerMenu(namespace: string, key: string, config: Record<string, unknown>): void;
      get(namespace: string, key: string): unknown;
      set(namespace: string, key: string, value: unknown): Promise<unknown>;
    };
    i18n: { localize(key: string): string; format(key: string, data: Record<string, string>): string };
  };

  const canvas:
    | {
        scene: SceneDocument | null;
        /** The token layer: the placeables this client has selected. */
        tokens?: { controlled: { document: TokenDocument }[] };
      }
    | undefined;

  /** Foundry 14 ForcedReplacement: an update writes the value whole instead of merging it into the stored one. */
  function _replace<T>(value: T): T;

  const ui: {
    notifications: {
      error(message: string, options?: { localize?: boolean }): void;
      info(message: string, options?: { localize?: boolean }): void;
      warn(message: string, options?: { localize?: boolean }): void;
    };
  };

  const CONFIG: {
    queries: Record<string, (data: unknown, context: { user: UserDocument }) => unknown>;
    specialStatusEffects: { DEFEATED: string };
    statusEffects: Iterable<{ id: string; name: string; img: string }>;
  };

  const foundry: {
    utils: {
      randomID(): string;
      hasProperty(object: object, key: string): boolean;
      getProperty(object: object, key: string): unknown;
      expandObject(object: Record<string, unknown>): Record<string, unknown>;
      saveDataToFile(data: string, type: string, filename: string): void;
      readTextFromFile(file: File): Promise<string>;
      escapeHTML(value: string): string;
      fromUuid(uuid: string): Promise<unknown>;
    };
    applications: {
      instances: Map<string, ApplicationV2Instance>;
      ux: { FormDataExtended: new (form: HTMLFormElement) => { object: Record<string, unknown> } };
      api: {
        ApplicationV2: (new (options?: Record<string, unknown>) => ApplicationV2Instance) & {
          RENDER_STATES: { RENDERING: number; RENDERED: number };
        };
        HandlebarsApplicationMixin<T extends new (...args: never[]) => ApplicationV2Instance>(base: T): T;
        DialogV2: {
          confirm(options: { window: { title: string }; content: string }): Promise<boolean | null>;
        };
      };
    };
  };
}

export {};
