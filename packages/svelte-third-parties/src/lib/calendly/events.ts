import { onMount } from 'svelte';

type CalendlyMessage<Name extends string, Payload = object> = MessageEvent<{
  event: `calendly.${Name}`;
  payload: Payload;
}>;

export type DateAndTimeSelectedEvent = CalendlyMessage<'date_and_time_selected'>;
export type EventScheduledEvent = CalendlyMessage<
  'event_scheduled',
  {
    /** URI of the event in the API of Calendly. */
    event: { uri: string };
    /** URI of the invitee in the API of Calendly. */
    invitee: { uri: string };
  }
>;
export type EventTypeViewedEvent = CalendlyMessage<'event_type_viewed'>;
export type PageHeightResizeEvent = CalendlyMessage<'page_height', { /** Such as `1200px`. */ height: string }>;
export type ProfilePageViewedEvent = CalendlyMessage<'profile_page_viewed'>;

export interface CalendlyEventHandlers {
  onDateAndTimeSelected?: (event: DateAndTimeSelectedEvent) => void;
  onEventScheduled?: (event: EventScheduledEvent) => void;
  onEventTypeViewed?: (event: EventTypeViewedEvent) => void;
  onPageHeightResize?: (event: PageHeightResizeEvent) => void;
  onProfilePageViewed?: (event: ProfilePageViewedEvent) => void;
}

/** The name of an event of Calendly without its prefix. `undefined` for messages from anyone else. */
export function getEventName({ data, origin }: MessageEvent): string | undefined {
  if (!/^https:\/\/([\w-]+\.)*calendly\.com$/.test(origin) || typeof data?.event !== 'string') return;
  return data.event.replace(/^calendly\./, '');
}

/** Calls the handlers for the events of every booking page in the page. Call it during the initialization of a component. */
export function useCalendlyEventListener(eventHandlers: CalendlyEventHandlers): void {
  onMount(() => {
    const onmessage = (event: MessageEvent) => {
      switch (getEventName(event)) {
        case 'date_and_time_selected':
          return eventHandlers.onDateAndTimeSelected?.(event);
        case 'event_scheduled':
          return eventHandlers.onEventScheduled?.(event);
        case 'event_type_viewed':
          return eventHandlers.onEventTypeViewed?.(event);
        case 'page_height':
          return eventHandlers.onPageHeightResize?.(event);
        case 'profile_page_viewed':
          return eventHandlers.onProfilePageViewed?.(event);
      }
    };
    window.addEventListener('message', onmessage);
    return () => window.removeEventListener('message', onmessage);
  });
}
