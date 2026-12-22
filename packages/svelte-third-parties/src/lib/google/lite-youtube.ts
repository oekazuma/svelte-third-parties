const PRIVACY_ENHANCED_HOST = 'https://www.youtube-nocookie.com';

export interface YouTubePlayerEvent<Data = null> {
  /** The player. Install `@types/youtube` and annotate the parameter, for example with `YT.PlayerEvent`, to type it. */
  // oxlint-disable-next-line typescript/no-explicit-any
  target: any;
  data: Data;
}

/** [Events](https://developers.google.com/youtube/iframe_api_reference#Events) of the YouTube IFrame Player API. */
export interface YouTubePlayerEvents {
  onReady?: (event: YouTubePlayerEvent) => void;
  /** `data` is `-1` (unstarted), `0` (ended), `1` (playing), `2` (paused), `3` (buffering) or `5` (cued). */
  onStateChange?: (event: YouTubePlayerEvent<number>) => void;
  onPlaybackQualityChange?: (event: YouTubePlayerEvent<string>) => void;
  onPlaybackRateChange?: (event: YouTubePlayerEvent<number>) => void;
  onError?: (event: YouTubePlayerEvent<number>) => void;
  onApiChange?: (event: YouTubePlayerEvent) => void;
  onAutoplayBlocked?: (event: YouTubePlayerEvent) => void;
}

const EVENT_NAMES = [
  'onReady',
  'onStateChange',
  'onPlaybackQualityChange',
  'onPlaybackRateChange',
  'onError',
  'onApiChange',
  'onAutoplayBlocked'
] as const satisfies (keyof YouTubePlayerEvents)[];

type Listener = (event: YouTubePlayerEvent<never>) => void;

interface Player {
  playVideo(): void;
  addEventListener(name: string, listener: Listener): void;
}

interface PlayerApi {
  Player: new (element: HTMLElement, options: Record<string, unknown>) => Player;
}

/** The parts of the element from `lite-youtube-embed` that the overrides rely on. */
interface LiteYouTube extends HTMLElement {
  constructor: { loadYTPlayerApi(): Promise<void> };
  videoId: string;
  preparedPromise?: Promise<void>;
  preparedPlayer?: Player;
  getParams(): URLSearchParams;
  createBasicIframe(): HTMLIFrameElement;
  activate(): Promise<unknown>;
  /** Set by `loadLiteYouTube`. */
  getEvents?: () => YouTubePlayerEvents | undefined;
}

/** Listeners that call the handlers the component has at the time of the event. */
function createListeners(element: LiteYouTube): Record<(typeof EVENT_NAMES)[number], Listener> {
  const entries = EVENT_NAMES.map((name) => {
    const listener: Listener = (event) => (element.getEvents?.()?.[name] as Listener | undefined)?.(event);
    return [name, listener];
  });
  return Object.fromEntries(entries);
}

let originalActivate: LiteYouTube['activate'] | undefined;

/**
 * lite-youtube-embed plays from `www.youtube.com` in Safari, on mobile and with `js-api`, and offers no option for it.
 * `append` and `addYTPlayerIframe` cover both places that use this host, so check them when the dependency is updated.
 */
const overrides = {
  // Safari on iPhone and iPad: the iframe that is prepared before the tap
  append(this: LiteYouTube, ...nodes: (Node | string)[]): void {
    for (const node of nodes) {
      if (node instanceof HTMLIFrameElement) {
        node.src = node.src.replace(/^https:\/\/www\.youtube\.com(?=\/)/, PRIVACY_ENHANCED_HOST);
      }
    }
    Element.prototype.append.apply(this, nodes);
  },

  // The player that is created after the click
  async addYTPlayerIframe(this: LiteYouTube): Promise<Player> {
    try {
      await this.constructor.loadYTPlayerApi();
    } catch (error) {
      // A content blocker may stop the API. The video can still play, only without events and `getYTPlayer()`.
      this.append(this.createBasicIframe());
      throw error;
    }

    const listeners = createListeners(this);
    const placeholder = document.createElement('div');
    this.append(placeholder);

    const { YT } = window as unknown as { YT: PlayerApi };
    return new Promise((resolve) => {
      const player = new YT.Player(placeholder, {
        host: PRIVACY_ENHANCED_HOST,
        width: '100%',
        videoId: this.videoId,
        playerVars: Object.fromEntries(this.getParams()),
        events: {
          ...listeners,
          onReady: (event: YouTubePlayerEvent<never>) => {
            player.playVideo();
            resolve(player);
            listeners.onReady(event);
          }
        }
      });
    });
  },

  // The click listener ignores this promise, so a blocked API would become an unhandled rejection.
  // `getYTPlayer()` returns the promise of the player instead and still rejects.
  async activate(this: LiteYouTube): Promise<void> {
    await originalActivate?.call(this).catch((error: unknown) => {
      console.warn('svelte-third-parties: the YouTube player API is not available', error);
    });
  },

  // lite-youtube-embed stops at a width of 640 pixels, which is blurry in wide embeds and on high-density screens
  async upgradePosterImage(this: LiteYouTube): Promise<void> {
    // Leaves the network to more important requests first
    await new Promise((resolve) => setTimeout(resolve, 100));

    const sizes = this.clientWidth * devicePixelRatio > 640 ? ['hq720', 'sddefault'] : ['sddefault'];
    for (const size of sizes) {
      const image = new Image();
      image.fetchPriority = 'low';
      image.src = `https://i.ytimg.com/vi_webp/${encodeURIComponent(this.videoId)}/${size}.webp`;
      // For a size that does not exist, YouTube sends a placeholder that is 120 pixels wide.
      const exists = await image.decode().then(
        () => image.naturalWidth > 120,
        () => false
      );
      if (exists) {
        this.style.backgroundImage = `url("${image.src}")`;
        return;
      }
    }
  }
};

/** Defines the `<lite-youtube>` element. Call it with every element that is rendered. */
export async function loadLiteYouTube(
  element: HTMLElement,
  getEvents: () => YouTubePlayerEvents | undefined
): Promise<void> {
  // The import upgrades the elements that exist, which already prepares the iframe on iPhone and iPad.
  // They need the overrides before that, while later elements get them from the prototype.
  Object.assign(element, overrides, { getEvents });

  // Imported on the client only, because the module extends `HTMLElement` as soon as it is evaluated.
  // @ts-expect-error the package has no type definitions
  await import('lite-youtube-embed');
  const prototype: LiteYouTube = customElements.get('lite-youtube')!.prototype;
  originalActivate ??= prototype.activate;
  Object.assign(prototype, overrides);

  // Safari leaves elements cloned from a template before the definition without a registry and never upgrades them.
  customElements.initialize?.(element);

  listenToPreparedPlayer(element as LiteYouTube);
}

/** Safari on iPhone and iPad: lite-youtube-embed creates this player itself and only waits until it is ready. */
async function listenToPreparedPlayer(element: LiteYouTube): Promise<void> {
  await element.preparedPromise;
  const player = element.preparedPlayer;
  if (!player) return;

  const { onReady, ...listeners } = createListeners(element);
  for (const [name, listener] of Object.entries(listeners)) player.addEventListener(name, listener);
  onReady({ target: player, data: null as never });
}
