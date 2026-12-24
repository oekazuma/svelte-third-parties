export type EmbedType = 'Inline' | 'PopupText' | 'PopupWidget';

export interface Prefill {
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  /** Email addresses of the guests. */
  guests?: string[];
  /** Answers to the questions of the event type: `a1` for the first one, up to `a10`. */
  customAnswers?: Partial<Record<`a${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}`, string>>;
  location?: string;
  /** The day to show first. */
  date?: Date;
}

export interface PageSettings {
  hideEventTypeDetails?: boolean;
  hideLandingPageDetails?: boolean;
  /** Hides the cookie banner of Calendly. Visitors then cannot agree to cookies in the booking page. */
  hideGdprBanner?: boolean;
  /** Hex color. Calendly applies colors only to accounts with a paid plan. */
  backgroundColor?: string;
  textColor?: string;
  primaryColor?: string;
}

export interface Utm {
  utmCampaign?: string;
  utmSource?: string;
  utmMedium?: string;
  utmContent?: string;
  utmTerm?: string;
  salesforce_uuid?: string;
}

export interface CalendlyOptions {
  /** The `https` URL of your scheduling page or of an event type. */
  url: string;
  /** What Calendly fills in for the visitor. A change reaches the open booking page without loading it again. */
  prefill?: Prefill;
  pageSettings?: PageSettings;
  /** Campaign of the booking. Defaults to the `utm_*` parameters in the URL of your page. */
  utm?: Utm;
}

const UTM_PARAMETERS = ['utm_campaign', 'utm_source', 'utm_medium', 'utm_content', 'utm_term', 'salesforce_uuid'];

// `URL.canParse` needs Safari 17
function parseUrl(url: string) {
  try {
    return new URL(url);
  } catch {
    return;
  }
}

const snakeCase = (name: string) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/**
 * The URL of the booking page inside of `page`. The name, the addresses and the answers of the visitor are not in it,
 * see `getPrefillPayload`. `undefined` when `url` is not an `https` URL, because a `javascript:` URL would run in the page.
 */
export function getCalendlyUrl(
  { url, prefill, pageSettings, utm }: CalendlyOptions,
  embedType: EmbedType,
  page: Pick<Location, 'host' | 'search'>
): string | undefined {
  const result = parseUrl(url);
  if (result?.protocol !== 'https:') {
    console.error(`svelte-third-parties: Calendly needs an https URL, not "${url}"`);
    return;
  }
  const query = result.searchParams;
  result.hash = '';

  const campaign = new URLSearchParams(page.search);
  for (const name of UTM_PARAMETERS) {
    const value = campaign.get(name);
    if (value && !query.has(name)) query.set(name, value);
  }
  for (const [name, value] of Object.entries(pageSettings ?? {})) {
    if (value) query.set(snakeCase(name), value === true ? '1' : value.replace(/^#/, ''));
  }
  for (const [name, value] of Object.entries(utm ?? {})) {
    if (value) query.set(snakeCase(name), value);
  }
  if (prefill?.location) query.set('location', prefill.location);
  if (prefill?.date) {
    const { date } = prefill;
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    query.set('date', `${month}-${String(date.getDate()).padStart(2, '0')}`);
    // Without it Calendly shows the current month
    query.set('month', month);
  }

  // Calendly ignores the prefill message unless this is the host of the page around it
  query.set('embed_domain', page.host);
  query.set('embed_type', embedType);
  return result.href;
}

/** The content of the `calendly.prefill` message. */
export function getPrefillPayload(prefill: Prefill = {}): Record<string, string | string[]> | undefined {
  const { name, firstName, lastName, email, guests = [], customAnswers } = prefill;
  const fields = { name, first_name: firstName, last_name: lastName, email, guests: guests.filter(Boolean) };
  const filled = Object.entries({ ...fields, ...customAnswers }).filter(([, value]) => value?.length);
  return filled.length ? (Object.fromEntries(filled) as Record<string, string | string[]>) : undefined;
}
