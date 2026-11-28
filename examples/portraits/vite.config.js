export default {
  optimizeDeps: { exclude: ['amsal-avatars', 'amsal-avatars/dom', 'amsal-avatars/examples'] },
  build: { rolldownOptions: { input: ['index.html', 'benchmark.html'] } },
};
