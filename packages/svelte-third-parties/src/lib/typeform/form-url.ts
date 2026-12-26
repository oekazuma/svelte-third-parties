import { parseHttpsUrl } from '../https-url.js';

export type EmbedType = 'embed-widget' | 'popup-blank' | 'popup-drawer' | 'popup-popover' | 'popup-side-panel';

export interface FormUrlOptions {
  /** ID of the form, the last part of its address, or the whole `https` address. */
  id: string;
  /** Where the data of your Typeform account is. Defaults to `us`. */
  region?: 'us' | 'eu';
  /** Your own domain for forms. */
  domain?: string;
  /** Values for the hidden fields of the form. They stay out of the request for the form. */
  hidden?: Record<string, string>;
  /** Answers the first question: the reference of the question and that of the answer. */
  preselect?: Record<string, string>;
  /** Passes on parameters in the URL of your page as hidden fields: all of them, or the ones that you list. */
  transitiveSearchParams?: boolean | string[];
  /** Parameters for the tracking of Typeform, such as `utm_source`. */
  tracking?: Record<string, string>;
  /** Adds the page and the visitor of HubSpot as hidden fields. */
  hubspot?: boolean;
  /** Lets the Google Analytics of the form use the visitor of your page. With several IDs in the page set the one to use. */
  shareGaInstance?: boolean | string;
  /** Site around the form in the statistics of Typeform. Defaults to the host of the page. */
  source?: string;
  medium?: string;
  mediumVersion?: string;
  /** Hides the progress bar and the navigation. */
  hideFooter?: boolean;
  /** Hides the header of question groups and long questions. */
  hideHeaders?: boolean;
  /** Opacity of the background of the form, from 0 to 100. */
  opacity?: number;
  disableTracking?: boolean;
  /** For tests: answers are not saved. */
  enableSandbox?: boolean;
  /** Shows the form as on a phone. */
  forceTouch?: boolean;
  /** Where the form opens the address that follows it. Defaults to your page. */
  redirectTarget?: '_self' | '_top' | '_blank' | '_parent';
  /** Keeps scrolling and swiping from changing the question. */
  disableScroll?: boolean;
  /** Keeps `h1` elements out of the form. Defaults to `true` on pages that have one. */
  noHeading?: boolean;
  noScrollbars?: boolean;
}

export interface PageInfo {
  hostname: string;
  search: string;
  href: string;
  title: string;
  cookie: string;
  /** Whether the page has an `h1`. */
  heading: boolean;
}

/** Typeform's own addresses for forms, in the United States and in Europe. */
export const FORM_ORIGINS = ['https://form.typeform.com', 'https://form.typeform.eu'];

/** The form gives it back with every message. The iframe tells the forms apart, so all of them have the same one. */
export const EMBED_ID = 'svelte-third-parties';

export const getPageInfo = (): PageInfo => ({
  hostname: location.hostname,
  search: location.search,
  href: location.href,
  title: document.title,
  cookie: document.cookie,
  heading: !!document.querySelector('h1')
});

/** The ID alone, also when `id` is the address of the form. */
export const getFormId = (id: string): string => parseHttpsUrl(id)?.pathname.match(/[^/]+(?=\/?$)/)?.[0] ?? id;

/** The address of the form inside of `page`, or `undefined` when it would not be an `https` URL. */
export function getFormUrl(
  { id, region, domain, hidden, preselect, transitiveSearchParams, tracking, hubspot, ...options }: FormUrlOptions,
  type: EmbedType,
  page: PageInfo,
  extra: Record<string, boolean> = {}
): string | undefined {
  const host = domain || `form.typeform.${region === 'eu' ? 'eu' : 'com'}`;
  const url = parseHttpsUrl(/^https?:/i.test(id) ? id : `https://${host}/to/${id}`);
  if (!url) {
    console.error(`svelte-third-parties: Typeform needs the ID of a form or an https URL, not "${id}" at "${host}"`);
    return;
  }

  const query = url.searchParams;
  // `undefined` leaves what the address of the form says, and `false` turns it off
  const settings = {
    'typeform-embed-id': EMBED_ID,
    'typeform-embed': type,
    'typeform-source': options.source ?? page.hostname.replace(/^www\./, ''),
    'typeform-medium': options.medium ?? 'svelte-third-parties',
    'typeform-medium-version': options.mediumVersion,
    'embed-hide-footer': options.hideFooter,
    'embed-hide-headers': options.hideHeaders,
    'embed-opacity': options.opacity?.toString(),
    'disable-tracking': options.enableSandbox || options.disableTracking,
    'enable-sandbox': options.enableSandbox,
    'share-ga-instance': options.shareGaInstance && true,
    'force-touch': options.forceTouch,
    'typeform-embed-redirect-target': options.redirectTarget,
    'typeform-embed-handles-redirect': '1',
    'typeform-embed-disable-scroll': options.disableScroll,
    'typeform-embed-no-heading': options.noHeading ?? (page.heading || undefined),
    'typeform-embed-no-scrollbars': options.noScrollbars,
    ...extra
  };
  for (const [name, value] of Object.entries(settings)) {
    if (value) query.set(name, String(value));
    else if (value === false) query.delete(name);
  }

  const fields = { ...hidden };
  if (hubspot) {
    fields.hubspot_page_name = page.title;
    fields.hubspot_page_url = page.href;
    fields.hubspot_utk = /(?:^|; )hubspotutk=([^;]*)/.exec(page.cookie)?.[1] ?? '';
  }
  const hash = new URLSearchParams(url.hash.slice(1));
  // Sorted, because another order must not load the form again
  for (const [name, value] of Object.entries(fields).sort()) if (value) hash.set(name, value);
  const [answer] = Object.entries(preselect ?? {});
  if (answer?.[1]) hash.set(`answers-${answer[0]}`, answer[1]);

  if (transitiveSearchParams) {
    for (const [name, value] of new URLSearchParams(page.search)) {
      const wanted = transitiveSearchParams === true || transitiveSearchParams.includes(name);
      // Behind the other fields: Typeform ignores the case of a name and takes the first one
      if (wanted && value && !hash.has(name)) hash.set(name, value);
    }
  }
  for (const [name, value] of Object.entries(tracking ?? {}).sort()) {
    if (value && !(name in settings)) query.set(name, value);
  }

  url.hash = hash.toString();
  return url.href;
}
