import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** The npm package: `amsal` (core), `amsal/dom`, `amsal/react`, `amsal/native`, `amsal/examples`, `amsal/element`, `amsal/voice` and `amsal/assistant`. */
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'lib',
    copyPublicDir: false,
    emptyOutDir: true,
    sourcemap: true,
    minify: false,
    lib: {
      entry: { index: 'src/core/index.ts', dom: 'src/dom.ts', react: 'src/react.ts', native: 'src/native/index.ts', examples: 'src/examples.ts', element: 'src/element.ts', voice: 'src/voice.ts', assistant: 'src/assistant.ts' },
      formats: ['es'],
    },
    rolldownOptions: {
      external: [/^react($|\/)/, /^react-dom($|\/)/, /^react-native($|\/)/, /^react-native-svg($|\/)/],
      // Next.js (App Router) needs the hook-using entry marked as client code, so server pages can import it.
      output: { banner: (chunk) => (chunk.isEntry && chunk.name === 'react' ? "'use client';" : '') },
    },
  },
});
