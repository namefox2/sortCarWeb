import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages 주소: https://namefox2.github.io/sortCarWeb/
export default defineConfig({
  plugins: [react()],
  base: '/sortCarWeb/',
})
