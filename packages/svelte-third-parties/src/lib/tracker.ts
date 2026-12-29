import { requestSingle, waitFor, type LoadTrigger } from './load-script.js';

/**
 * For a service whose calls wait for its script, and give up when nothing loads it any more, for example because a
 * content blocker has stopped it.
 */
export function createTracker(name: string, hasRun: () => boolean) {
  let known = false;
  const loads = new Set<Promise<void>>();

  return {
    /** Tells that the page has the component, also when it loads nothing. */
    announce() {
      known = true;
    },

    /** Loads the script. Returns a function that cancels a load that still waits for its trigger. */
    load(selector: string, url: URL, attributes: Record<string, unknown>, trigger?: LoadTrigger): () => void {
      let end = () => {};
      const load = new Promise<void>((resolve) => (end = resolve));
      loads.add(load);
      const finish = () => {
        loads.delete(load);
        end();
      };

      let started = false;
      const start = () => {
        started = true;
        requestSingle(selector, hasRun, url, attributes).then(finish, finish);
      };
      const cancel = trigger && !hasRun() ? waitFor(trigger, start) : start();
      return () => {
        cancel?.();
        if (!started) finish();
      };
    },

    /** Resolves when the script has run, or when no component loads it. */
    async settled() {
      if (!hasRun() && !known) console.warn(`svelte-third-parties: ${name} has not been initialized`);
      // Another component can take over from one that has gone
      while (!hasRun() && loads.size) await Promise.race(loads);
    }
  };
}
