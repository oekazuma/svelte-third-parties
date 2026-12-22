import { PLAYER_ORIGIN } from './vimeo-url.js';

type VimeoPlayerEventName =
  | 'play'
  | 'playing'
  | 'pause'
  | 'ended'
  | 'timeupdate'
  | 'progress'
  | 'seeking'
  | 'seeked'
  | 'texttrackchange'
  | 'chapterchange'
  | 'cuechange'
  | 'cuepoint'
  | 'volumechange'
  | 'playbackratechange'
  | 'bufferstart'
  | 'bufferend'
  | 'error'
  | 'loaded'
  | 'durationchange'
  | 'fullscreenchange'
  | 'qualitychange'
  | 'camerachange'
  | 'resize'
  | 'enterpictureinpicture'
  | 'leavepictureinpicture'
  | 'remoteplaybackavailabilitychange'
  | 'remoteplaybackconnecting'
  | 'remoteplaybackconnect'
  | 'remoteplaybackdisconnect'
  | 'interactivehotspotclicked'
  | 'interactiveoverlaypanelclicked'
  | 'likebuttonpressed'
  | 'watchlaterbuttonpressed';

/**
 * Handlers for the [events](https://github.com/vimeo/player.js#events) of the Vimeo Player SDK.
 * Install `@vimeo/player` and annotate the parameters to type them.
 */
export type VimeoPlayerEvents = {
  // oxlint-disable-next-line typescript/no-explicit-any
  [Name in VimeoPlayerEventName]?: (data: any, player: any) => void;
};

/** The parts of the player from the Vimeo Player SDK that the component relies on. */
export interface VimeoPlayer {
  ready(): Promise<void>;
  on(name: string, listener: (data: unknown) => void): void;
  off(name: string, listener: (data: unknown) => void): void;
  destroy(): Promise<void>;
}

const SDK_URL = `${PLAYER_ORIGIN}/api/player.js`;

/** Loads the Vimeo Player SDK. For an iframe that has a player already, the SDK returns that player. */
export async function createPlayer(iframe: HTMLIFrameElement): Promise<VimeoPlayer> {
  // Not a module, but unlike a script element an import needs no nonce.
  await import(/* @vite-ignore */ SDK_URL);
  // Nobody would destroy a player of an iframe that is gone, and it listens to the window.
  if (!iframe.isConnected) throw new Error('svelte-third-parties: the Vimeo video is not on the page anymore');
  const { Vimeo } = window as unknown as { Vimeo: { Player: new (iframe: HTMLIFrameElement) => VimeoPlayer } };
  return new Vimeo.Player(iframe);
}

/** Adds the handlers and returns a function that removes them. */
export function listen(player: VimeoPlayer, events: VimeoPlayerEvents): () => void {
  const listeners = Object.entries(events).map(
    ([name, handler]) => [name, (data: unknown) => handler?.(data, player)] as const
  );
  for (const [name, listener] of listeners) player.on(name, listener);
  return () => {
    for (const [name, listener] of listeners) player.off(name, listener);
  };
}

/** The name of the event that the message from the player is about. */
export function getEventName({ origin, data }: MessageEvent): string | undefined {
  if (origin === PLAYER_ORIGIN) return (typeof data === 'string' ? JSON.parse(data) : data)?.event;
}

/** Sends a command without the SDK, so that it does not have to be loaded for that. */
export function send(iframe: HTMLIFrameElement, method: string, value?: unknown): void {
  iframe.contentWindow?.postMessage({ method, value }, PLAYER_ORIGIN);
}

export interface VimeoVideo {
  title?: string;
  thumbnail_url?: string;
}

/** Looks the video up through [oEmbed](https://developer.vimeo.com/api/oembed/videos), which returns a thumbnail for `width`. */
export async function fetchVideo(page: string, width: number, signal: AbortSignal): Promise<VimeoVideo> {
  const query = new URLSearchParams({ url: page, width: String(Math.ceil(width)) });
  const response = await fetch(`https://vimeo.com/api/oembed.json?${query}`, { signal });
  if (!response.ok) throw new Error(`${response.status}`);
  return response.json();
}
