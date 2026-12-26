import { expect, test } from 'vite-plus/test';
import { toScript, toText } from '#lib/paypal/sdk-v5/sdk.ts';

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

test('a list of merchants wins in any order', () => {
  const merchantId = ['b', 'c'];
  const script = toScript({ clientId: 'a', merchantId, dataMerchantId: 'd' });
  expect(script).toBe(toScript({ dataMerchantId: 'd', merchantId, clientId: 'a' }));
  expect(JSON.parse(script!)[1]).toEqual([['data-merchant-id', 'b,c']]);
});

test('there is no script without a client ID', () => {
  expect(toScript({ currency: 'EUR' })).toBeUndefined();
});

test('the same values give the same text in any order of the keys', () => {
  expect(toText([{ style: { color: 'gold', height: 40 }, onError: () => 1 }])).toBe(
    toText([{ onError: () => 2, style: { height: 40, color: 'gold' } }])
  );
  expect(toText([1, 2])).not.toBe(toText([2, 1]));
  expect(toText([[]])).not.toBe(toText([{}]));
  expect(toText({ style: { height: 40 } })).not.toBe(toText({ style: { height: 45 } }));
});

test('values that JSON does not take have a text as well', () => {
  const cart = (total: bigint) => {
    const cart = { total, items: [] as object[] };
    cart.items.push({ cart });
    return cart;
  };
  expect(toText([cart(10n)])).toBe(toText([cart(10n)]));
  expect(toText([cart(10n)])).not.toBe(toText([cart(15n)]));
});

test('a value has a text of its own, and the same one where it is shared', () => {
  const values = [10, 10n, '10', '10n', () => 1, 'function', null, 'null', new Date(0), new Date(1)];
  const texts = values.map((value) => toText(value));
  expect(new Set(texts).size).toBe(texts.length);
  const style = { height: 40 };
  expect(toText([[style], { style }])).toBe(toText([[style], { style: { ...style } }]));
});
