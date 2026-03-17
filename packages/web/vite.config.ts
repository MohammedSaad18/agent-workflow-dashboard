import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
  },
  resolve: {
    alias: {
      '@agent-dash/ui': path.resolve(__dirname, '../ui/src'),
      '@agent-dash/core': path.resolve(__dirname, '../core/src'),
    },
  },
  css: {
    postcss: './postcss.config.cjs',
  },
  optimizeDeps: {
    include: ['react', 'react-dom', '@xyflow/react', 'zustand', 'lucide-react', 'clsx'],
  },
});
