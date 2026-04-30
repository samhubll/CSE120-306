import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'react': path.resolve('./node_modules/react'),
      'react-dom': path.resolve('./node_modules/react-dom'),
    }
  },
  server: {
    host: '127.0.0.1',
    port: 5173,

    // helps prevent file-watcher issues on Windows
    watch: {
      usePolling: true,
    },

    // HMR (make it consistent with server config)
    hmr: {
      protocol: 'ws',
      host: '127.0.0.1',
      port: 5173,
    },

    proxy: {
      // API routes
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
        ws: true
      },

      // image history routes
      '/history_images': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
        ws: true
      },

      // OPTIONAL (important if you later use uploads directly)
      '/uploads': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
        ws: true
      }
    }
  }
})