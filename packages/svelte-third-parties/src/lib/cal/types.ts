type Theme = 'light' | 'dark' | 'auto';
type Layout = 'month_view' | 'week_view' | 'column_view';

/** Part of the URL of the booking page. Fills in the form too, for example with `name`, `email` and `notes`. */
export interface CalConfig {
  theme?: Theme;
  layout?: Layout;
  /** Cal.com uses only the `id`. */
  iframeAttrs?: Record<string, string> & { id?: string };
  [parameter: string]: string | string[] | Record<string, string> | undefined;
}

export interface CalInit {
  origin?: string;
  calOrigin?: string;
  debug?: boolean;
  uiDebug?: boolean;
}

export interface CalUi {
  theme?: Theme;
  layout?: Layout;
  hideEventTypeDetails?: boolean;
  /** CSS variables of the booking page, for example `{ light: { 'cal-brand': '#0070f3' } }`. */
  cssVarsPerTheme?: { light?: Record<string, string>; dark?: Record<string, string> };
  [option: string]: unknown;
}

export interface CalBooking {
  uid?: string;
  title?: string;
  startTime?: string;
  endTime?: string;
  eventTypeId?: number | null;
  status?: string;
  paymentRequired: boolean;
  isRecurring: boolean;
  /** Only with `isRecurring`. */
  allBookings?: { startTime: string; endTime: string }[];
  videoCallUrl?: string;
}

type Data = Record<string, unknown>;

/** The [events](https://cal.com/help/embedding/embed-events) of Cal.com with their data. */
export interface CalEvents {
  bookingSuccessfulV2: CalBooking;
  rescheduleBookingSuccessfulV2: CalBooking;
  bookingCancelled: Data;
  dryRunBookingSuccessfulV2: Omit<CalBooking, 'uid'>;
  dryRunRescheduleBookingSuccessfulV2: Omit<CalBooking, 'uid'>;
  bookerReady: { eventId: number; eventSlug: string };
  bookerViewed: Data;
  bookerReopened: Data;
  bookerReloaded: Data;
  eventTypeSelected: { eventType: unknown };
  linkReady: Data;
  linkPrerendered: Data;
  linkFailed: { code: string; msg: string; data: { url: string } };
  navigatedToBooker: Data;
  routed: { actionType: string; actionValue: string };
  slotsFetched: Data;
  /** Older name of `bookerReady`. */
  availabilityLoaded: { eventId: number; eventSlug: string };
  /** Older names, with more personal data. */
  bookingSuccessful: Data;
  rescheduleBookingSuccessful: Data;
}

/** What an event has in `detail`. */
export type CalEvent<Type extends keyof CalEvents | '*' = '*'> = {
  [Name in keyof CalEvents]: { type: Name; namespace: string; fullType: string; data: CalEvents[Name] };
}[Type extends keyof CalEvents ? Type : keyof CalEvents];

/** Such as `__iframeReady`. Only a listener for `*` gets them. */
interface InternalEvent {
  type: `__${string}`;
  namespace: string;
  fullType: string;
  data: Data;
}

export type EmbedEvent<Type extends keyof CalEvents | '*' = '*'> = CustomEvent<
  CalEvent<Type> | (Type extends '*' ? InternalEvent : never)
>;
