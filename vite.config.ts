import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    // tsconfig.app.json 의 "@/*" → src/* 별칭을 그대로 사용
    tsconfigPaths: true,
  },
  server: {
    // 휴대폰에서 같은 Wi-Fi로 접속해 확인할 수 있게 LAN에 노출
    host: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
