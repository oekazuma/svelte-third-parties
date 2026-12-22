const PRIVACY_ENHANCED_HOST = 'https://www.youtube-nocookie.com';

interface Player {
  playVideo(): void;
}

interface PlayerApi {
  Player: new (element: HTMLElement, options: Record<string, unknown>) => Player;
}

/** The parts of the element from `lite-youtube-embed` that the overrides rely on. */
interface LiteYouTube extends HTMLElement {
  constructor: { loadYTPlayerApi(): Promise<void> };
  videoId: string;
  getParams(): URLSearchParams;
}

/**
 * lite-youtube-embed plays from `www.youtube.com` in Safari, on mobile and with `js-api`, and offers no option for it.
 * Both places that use this host are overridden here, so check them when the dependency is updated.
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
    await this.constructor.loadYTPlayerApi();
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
          onReady: () => {
            player.playVideo();
            resolve(player);
          }
        }
      });
    });
  }
};

/** Defines the `<lite-youtube>` element. Call it with every element that is rendered. */
export async function loadLiteYouTube(element: HTMLElement): Promise<void> {
  // The import upgrades the elements that exist, which already prepares the iframe on iPhone and iPad.
  // They need the overrides before that, while later elements get them from the prototype.
  Object.assign(element, overrides);

  // Imported on the client only, because the module extends `HTMLElement` as soon as it is evaluated.
  // @ts-expect-error the package has no type definitions
  await import('lite-youtube-embed');
  Object.assign(customElements.get('lite-youtube')!.prototype, overrides);

  // Safari leaves elements cloned from a template before the definition without a registry and never upgrades them.
  customElements.initialize?.(element);
}
