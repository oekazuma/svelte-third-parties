/** `undefined` for anything but an `https` URL, because a `javascript:` URL in an iframe would run in the page. */
export function parseHttpsUrl(url: string): URL | undefined {
  // `URL.canParse` needs Safari 17
  try {
    const result = new URL(url);
    return result.protocol === 'https:' ? result : undefined;
  } catch {
    return;
  }
}
