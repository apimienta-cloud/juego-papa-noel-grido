import { defineConfig } from 'vite';

// GitHub Pages sirve el sitio en https://<usuario>.github.io/<repo>/,
// asi que Vite necesita saber ese subpath. En el workflow de deploy se pasa
// como variable de entorno; en local queda en '/'.
//
// Si manana el juego va a un dominio propio (ej. navidad.grido.com.uy),
// alcanza con dejar BASE_PATH vacio y el build sale con base '/'.
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  build: {
    target: 'es2020',
    assetsInlineLimit: 4096,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Phaser en su propio chunk: cachea aparte del codigo del juego,
        // asi un fix de balance no invalida el megabyte del motor.
        // (Vite 8 usa rolldown, que pide la forma de funcion.)
        manualChunks(id) {
          if (id.includes('node_modules/phaser')) return 'phaser';
          return null;
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
});
