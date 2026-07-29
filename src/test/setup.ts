import "@testing-library/jest-dom";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

// jsdom non implementa lo scrolling: stub per evitare rumore nei test.
Object.defineProperty(window, "scrollTo", { writable: true, value: () => {} });
Object.defineProperty(Element.prototype, "scrollIntoView", {
  writable: true,
  value: () => {},
});
