import { create } from "zustand";

// ── Is the page's main header on screen? ────────────────────
// The main Header reports it (IntersectionObserver); the StickyHeader slides in only
// when it's gone. The first report after a page opens doesn't animate, so a page opened
// already scrolled shows the sticky header at once instead of sliding it in.

interface MainHeaderState {
  inView: boolean;
  animate: boolean;
  hasReported: boolean;
  reportInView: (inView: boolean) => void;
  // -- The main header left the page (navigation): hide the sticky until the next one reports --
  reset: () => void;
}

const useMainHeaderStore = create<MainHeaderState>((set) => ({
  // -- Until a main header reports, assume it's on screen: the sticky header stays hidden --
  inView: true,
  animate: false,
  hasReported: false,
  reportInView: (inView) =>
    set((state) => ({ inView, animate: state.hasReported, hasReported: true })),
  reset: () => set({ inView: true, animate: false, hasReported: false }),
}));

export default useMainHeaderStore;
