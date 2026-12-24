import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// Cổng dev và cổng backend lấy từ biến môi trường để chạy song song với dự án khác đang giữ
// 3000/8081 trên cùng máy. Mặc định giữ nguyên 3000 → 127.0.0.1:8081.
//   VITE_DEV_PORT=3100 VITE_API_PROXY=http://127.0.0.1:8082 npm run dev
// Đọc thẳng process.env (không loadEnv): `vitest.config.ts` gọi mergeConfig với config NÀY nên
// export phải là object, không phải callback — callback làm vitest chết "Cannot merge config in
// form of callback".
const apiTarget = process.env.VITE_API_PROXY || 'http://127.0.0.1:8081'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: Number(process.env.VITE_DEV_PORT) || 3000,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/ws': {
        target: apiTarget.replace(/^http/, 'ws'),
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
