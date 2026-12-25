import { expect, test } from 'vite-plus/test';
import { toScript } from '#lib/paypal/sdk-v5/sdk.ts';

const parse = (options: Parameters<typeof toScript>[0]) => JSON.parse(toScript(options)!);

test('options go to the URL, those with `data` to the attributes', () => {
  expect(
    parse({
      disableFunding: ['card', 'venmo'],
      clientId: 'a&b',
      vault: true,
      locale: '',
      currency: undefined,
      dataCspNonce: 'abc',
      dataUserIdToken: 'token',
      crossorigin: 'anonymous'
    })
  ).toEqual([
    'https://www.paypal.com/sdk/js?client-id=a%26b&disable-funding=card%2Cvenmo&vault=true',
    [
      ['crossorigin', 'anonymous'],
      ['data-csp-nonce', 'abc'],
      ['data-user-id-token', 'token']
    ]
  ]);
});

test('the order of the options does not matter', () => {
  expect(toScript({ clientId: 'a', currency: 'EUR', dataUid: '1', dataPageType: 'checkout' })).toBe(
    toScript({ dataPageType: 'checkout', dataUid: '1', currency: 'EUR', clientId: 'a' })
  );
});

test('several merchants go to an attribute', () => {
  expect(parse({ clientId: 'a', merchantId: ['b', 'c'], environment: 'sandbox' })).toEqual([
    'https://www.sandbox.paypal.com/sdk/js?client-id=a&merchant-id=*',
    [['data-merchant-id', 'b,c']]
  ]);
});

test('there is no script without a client ID', () => {
  expect(toScript({ currency: 'EUR' })).toBeUndefined();
});
