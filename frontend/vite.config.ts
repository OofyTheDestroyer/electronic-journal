import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react'; // Исправили импорт на стандартный плагин
import tailwindcss from '@tailwindcss/vite';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), 
  ],
});