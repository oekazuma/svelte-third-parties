import { expect, test, vi } from 'vite-plus/test';
import { getCalendlyUrl, getPrefillPayload } from '#lib/calendly/calendly-url.ts';

const page = { host: 'example.com:8080', search: '' };
const parse = (...args: Parameters<typeof getCalendlyUrl>) => {
  const url = new URL(getCalendlyUrl(...args)!);
  return { path: url.origin + url.pathname, ...Object.fromEntries(url.searchParams) };
};

test('tells Calendly the page around it and keeps the parameters of the URL', () => {
  expect(parse({ url: 'https://calendly.com/you/30min?month=2027-01#top' }, 'Inline', page)).toEqual({
    path: 'https://calendly.com/you/30min',
    month: '2027-01',
    embed_domain: 'example.com:8080',
    embed_type: 'Inline'
  });
});

test('passes on the settings, the UTM parameters, the location and the date with its month', () => {
  const pageSettings = {
    backgroundColor: '#ffffff',
    textColor: '4d5055',
    primaryColor: '#00a2ff',
    hideEventTypeDetails: true,
    hideLandingPageDetails: false,
    hideGdprBanner: true
  };
  expect(
    parse(
      {
        url: 'https://calendly.com/you',
        pageSettings,
        utm: { utmSource: 'news letter', utmTerm: '#1 choice', salesforce_uuid: 'id' },
        prefill: { location: '+1 555', date: new Date(2027, 0, 5) }
      },
      'PopupText',
      page
    )
  ).toEqual({
    path: 'https://calendly.com/you',
    background_color: 'ffffff',
    text_color: '4d5055',
    primary_color: '00a2ff',
    hide_event_type_details: '1',
    hide_gdpr_banner: '1',
    utm_source: 'news letter',
    utm_term: '#1 choice',
    salesforce_uuid: 'id',
    location: '+1 555',
    date: '2027-01-05',
    month: '2027-01',
    embed_domain: 'example.com:8080',
    embed_type: 'PopupText'
  });
  // the object may be shared or frozen, and react-calendly changes it
  expect(pageSettings.backgroundColor).toBe('#ffffff');
});

test('takes over the campaign of the page, unless the URL or the props name one', () => {
  const search = '?utm_source=page&utm_medium=page&utm_campaign=page&utm_term=&secret=1';
  expect(
    parse({ url: 'https://calendly.com/you?utm_medium=url', utm: { utmCampaign: 'prop' } }, 'Inline', {
      ...page,
      search
    })
  ).toMatchObject({ utm_source: 'page', utm_medium: 'url', utm_campaign: 'prop' });
  expect(getCalendlyUrl({ url: 'https://calendly.com/you' }, 'Inline', { ...page, search })).not.toContain('secret');
});

test('keeps names, addresses and answers out of the URL and sends it as Calendly expects', () => {
  const prefill = {
    name: 'Ada Lovelace',
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
    guests: ['bob@example.com', ''],
    customAnswers: { a1: 'yes', a10: 'no' }
  };
  expect(getCalendlyUrl({ url: 'https://calendly.com/you', prefill }, 'Inline', page)).toBe(
    getCalendlyUrl({ url: 'https://calendly.com/you' }, 'Inline', page)
  );
  expect(getPrefillPayload(prefill)).toEqual({
    name: 'Ada Lovelace',
    first_name: 'Ada',
    last_name: 'Lovelace',
    email: 'ada@example.com',
    guests: ['bob@example.com'],
    a1: 'yes',
    a10: 'no'
  });
});

test('has nothing to send without personal data', () => {
  expect(getPrefillPayload(undefined)).toBeUndefined();
  expect(getPrefillPayload({ name: '', guests: [], customAnswers: {}, location: 'x' })).toBeUndefined();
});

test('refuses everything but https, which would run in the page', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  for (const url of ['javascript:alert(1)', 'http://calendly.com/you', 'you/30min', '']) {
    expect(getCalendlyUrl({ url }, 'Inline', page)).toBeUndefined();
  }
  expect(error).toHaveBeenCalledTimes(4);
});
