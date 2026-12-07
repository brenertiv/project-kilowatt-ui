import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';

type PageScroll = {
  /** The element that scrolls the page, or `null` for the window. */
  root: HTMLElement | null;
  /** The pinned content's `top`, as CSS: minus `main`'s top padding, which sticky content otherwise stops under, or the phone header's height. */
  top: string;
  /** Where pinned content sits, in pixels below the top of `root`'s box or of the window: 0, or the phone header's height. */
  edge: number;
  /** `main`'s side padding in theme spacing units, which a pinned band reaches across. */
  inset: number;
};

const PageScrollContext = createContext<PageScroll>({ root: null, top: '0px', edge: 0, inset: 2 });

/** Set by `AppShell`: what scrolls the page (`main` on wide screens, the window on phones), and where pinned content sits. */
export const PageScrollProvider = PageScrollContext.Provider;

/** Where the shell pins a page's content. Outside `AppShell`, the window with nothing above it. */
export const usePageScroll = () => useContext(PageScrollContext);

/** An element's border-box height, kept current, for the phone header a page's band pins under. Pass `measure` as its `ref`. */
export function useElementHeight<T extends HTMLElement>() {
  const [element, setElement] = useState<T | null>(null);
  const [height, setHeight] = useState(0);
  const measure = useCallback((node: T | null) => {
    setElement(node);
    if (node) setHeight(node.offsetHeight);
  }, []);
  useEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return { measure, height };
}

/**
 * Whether a band that starts `overlap`'s height above `sentinel` in the page (it overlaps what comes before by that
 * much) has reached the line pinned content sits on: whether the sentinel has passed above that line plus the overlap.
 * An `IntersectionObserver`, so it follows the layout as well as the scroll, and never feeds back into what it measures.
 *
 * @summary Whether a sticky band has reached the line where the page pins it.
 * @import import { usePinned } from 'src/components/pageScroll';
 */
export function usePinned(sentinel: HTMLElement | null, overlap: HTMLElement | null) {
  const { root, edge } = usePageScroll();
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    if (!sentinel || !overlap) return;
    const observer = new IntersectionObserver(([entry]) => setPinned(!entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0)), {
      root,
      rootMargin: `${-(edge + overlap.offsetHeight)}px 0px 0px 0px`,
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinel, overlap, root, edge]);
  return pinned;
}

// A property page's header shows the property's photo by its title until the header pins, and the scope button leaves
// its photo out meanwhile. The two sit in different trees (the page, the app bar), so the header says so here: how many
// headers show the photo now, and how many have pinned.
const titlePhoto = { shown: 0, pinned: 0 };
const titlePhotoListeners = new Set<() => void>();
const subscribeTitlePhoto = (listener: () => void) => {
  titlePhotoListeners.add(listener);
  return () => void titlePhotoListeners.delete(listener);
};
const notifyTitlePhoto = () => titlePhotoListeners.forEach((listener) => listener());

/**
 * For `PageHeader` at a property: `shown` while the property's photo is by the page's title, so the scope button leaves
 * it out; `pinned` once the header has pinned, so the button shows it.
 *
 * @summary Tells the scope button whether a property page's header shows the photo or has pinned.
 * @import import { useShowTitlePhoto } from 'src/components/pageScroll';
 */
export function useShowTitlePhoto(shown: boolean, pinned: boolean) {
  // Before paint, so a page that opens with the photo by its title never draws it in the scope button first.
  useLayoutEffect(() => {
    if (!shown) return;
    titlePhoto.shown += 1;
    notifyTitlePhoto();
    return () => {
      titlePhoto.shown -= 1;
      notifyTitlePhoto();
    };
  }, [shown]);
  useLayoutEffect(() => {
    if (!pinned) return;
    titlePhoto.pinned += 1;
    notifyTitlePhoto();
    return () => {
      titlePhoto.pinned -= 1;
      notifyTitlePhoto();
    };
  }, [pinned]);
}

/**
 * Whether a page's header shows the property's photo by its title now, so the scope button leaves its own out: pass it,
 * or-ed with "at property scope and not `usePropertyHeaderPinned`", as `ScopePicker`'s `hidePropertyPhoto`.
 *
 * @summary Whether a page header shows the property's photo by its title.
 * @import import { useTitlePhotoShown } from 'src/components/pageScroll';
 */
export const useTitlePhotoShown = () => useSyncExternalStore(subscribeTitlePhoto, () => titlePhoto.shown > 0, () => false);

/**
 * Whether a property page's header has pinned, so the scope button shows the property's photo.
 *
 * @summary Whether a property page's header has pinned.
 * @import import { usePropertyHeaderPinned } from 'src/components/pageScroll';
 */
export const usePropertyHeaderPinned = () => useSyncExternalStore(subscribeTitlePhoto, () => titlePhoto.pinned > 0, () => false);
