import { create } from "zustand";

// ----- Is the page's main header on screen? -----
// The main Header reports it (IntersectionObserver); the StickyHeader slides in only
// when it's gone. `animate` is false for the first report after a page opens, so a page
// opened already scrolled shows the sticky header at once instead of sliding it in.

interface MainHeaderState {
  inView: boolean;
  animate: boolean;
  report: (inView: boolean, animate: boolean) => void;
}

const useMainHeaderStore = create<MainHeaderState>((set) => ({
  // -- Until a main header reports, assume it's on screen: the sticky header stays hidden --
  inView: true,
  animate: false,
  report: (inView, animate) => set({ inView, animate }),
}));

export default useMainHeaderStore;
