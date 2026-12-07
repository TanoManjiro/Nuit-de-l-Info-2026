export type LoadingHandle = { done: () => Promise<void>; close: () => void };

/** One delayed window for overlapping foreground operations; no DOM dependency. */
export function createLoadingController(open: (title: string) => LoadingHandle, delay = 350) {
  const tasks = new Set<symbol>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let handle: LoadingHandle | undefined;
  let finishing: LoadingHandle | undefined;

  function clearTimer() {
    clearTimeout(timer);
    timer = undefined;
  }

  function begin(title: string) {
    const token = Symbol();
    tasks.add(token);
    if (finishing) {
      finishing.close();
      finishing = undefined;
    }
    if (!handle && !timer) {
      timer = setTimeout(() => {
        timer = undefined;
        if (tasks.size) handle = open(title);
      }, delay);
    }
    return token;
  }

  async function end(token: symbol, success = true) {
    if (!tasks.delete(token)) return;
    if (!success) {
      clearTimer();
      handle?.close();
      finishing?.close();
      handle = undefined;
      finishing = undefined;
      return;
    }
    if (tasks.size) return;
    clearTimer();
    const current = handle;
    handle = undefined;
    if (!current) return;
    finishing = current;
    try {
      await current.done();
    } finally {
      if (finishing === current) finishing = undefined;
    }
  }

  function dispose() {
    tasks.clear();
    clearTimer();
    handle?.close();
    finishing?.close();
    handle = undefined;
    finishing = undefined;
  }

  return { begin, end, dispose };
}