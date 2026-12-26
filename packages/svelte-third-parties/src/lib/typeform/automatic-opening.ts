export type Opening = 'load' | 'exit' | 'scroll' | 'time';

/** The popups that are open in the page. Each one gives the ID of its form. */
export const openForms = new Set<() => string>();

/** Calls `open` once, and returns a function that keeps it from doing so. */
export function openItself(when: Opening, value: number | undefined, open: () => void): (() => void) | undefined {
  if (when === 'load') return open() as undefined;

  if (when === 'time') {
    const timer = setTimeout(open, value);
    return () => clearTimeout(timer);
  }

  let lastY = 0;
  const reached =
    when === 'exit'
      ? ({ clientY, pointerType }: PointerEvent) => {
          // A finger only touches the top of the page, and does not leave it
          if (pointerType === 'touch') return false;
          const leaves = clientY < value! && clientY < lastY;
          lastY = clientY;
          return leaves;
        }
      : () => {
          const { scrollHeight } = document.documentElement;
          return (scrollY / scrollHeight) * 100 >= value! || scrollY + innerHeight >= scrollHeight;
        };

  const type = when === 'exit' ? 'pointermove' : 'scroll';
  const listener = (event: Event) => {
    if (!reached(event as PointerEvent)) return;
    stop();
    open();
  };
  const stop = () => document.removeEventListener(type, listener);
  document.addEventListener(type, listener);
  return stop;
}

const getCookie = (id: string) => `tf-${encodeURIComponent(id)}-closed=true`;

// The cookie of Typeform's own library. A sandboxed page can have none, and then throws.
export function wasClosed(id: string): boolean {
  try {
    return document.cookie.includes(getCookie(id));
  } catch {
    return false;
  }
}

export function rememberClosed(id: string) {
  try {
    document.cookie = `${getCookie(id)};Path=/`;
  } catch {
    // The form opens by itself again on the next page
  }
}
