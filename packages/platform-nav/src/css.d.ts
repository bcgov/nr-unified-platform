// Side-effect stylesheet imports (bundled into dist/style.css by Vite).
declare module '*.css';

// Images, inlined as data URLs by the Vite library build.
declare module '*.png' {
  const src: string;
  export default src;
}
