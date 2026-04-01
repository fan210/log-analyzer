import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // 部署到 GitHub Pages 时，仓库名作为子路径
  // 如果仓库名不是 log-analyzer，请修改这里
  base: '/log-analyzer/',
  plugins: [react()],
})
