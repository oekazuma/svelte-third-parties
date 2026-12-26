// The key and the format of Typeform's own library, so that visitors keep their state
const KEY = 'tfNotificationData';

function read(): Record<string, { hideUntilTime: number } | undefined> {
  // The browser can forbid the storage, and another script can have written into it
  try {
    return JSON.parse(localStorage.getItem(KEY)!) ?? {};
  } catch {
    return {};
  }
}

export const isUnread = (id: string) => Date.now() > (read()[id]?.hideUntilTime ?? 0);

export function hideUnread(id: string, days: number) {
  const hideUntilTime = Date.now() + days * 24 * 60 * 60 * 1000;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [id]: { hideUntilTime } }));
  } catch {
    // The dot is there again on the next page
  }
}
