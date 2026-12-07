import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { readdirSync } from 'node:fs'

const APP_MODULES = readdirSync(new URL('./src/apps', import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)

// ---------------------------------------------------------------------------
// 모듈 경계 규칙 (CLAUDE.md '폴더·모듈')
// - 두 단계 이상 위로 가는 상대경로(../../) 대신 @/ 별칭을 쓴다. 그래야 아래 규칙으로 경계를 검사할 수 있다.
// - core 는 apps·shell 을 모른다.
// - 기능 모듈(apps/*)은 다른 모듈과 shell 을 모른다.
// - shell 은 각 모듈의 routes.tsx 만 import 한다.
// ---------------------------------------------------------------------------
const NO_DEEP_RELATIVE = {
  regex: '^(\\.\\./){2,}',
  message: '두 단계 이상 위로 가는 상대경로 대신 @/ 별칭을 쓰세요.',
}

const boundary = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: [NO_DEEP_RELATIVE, ...patterns] }],
})

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'coverage'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-refresh': reactRefresh,
    },
    rules: {
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  reactHooks.configs.flat.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: boundary(),
  },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: boundary({
      regex: '^@/(apps|shell)(/|$)',
      message: 'core 는 apps·shell 을 import 할 수 없습니다. (공통 코드만 core 에 둡니다)',
    }),
  },
  // src/apps 아래 모듈마다 같은 규칙 (추후 apps/diary 도 자동 적용)
  ...APP_MODULES.map((name) => ({
    files: [`src/apps/${name}/**/*.{ts,tsx}`],
    rules: boundary(
      {
        regex: `^@/apps/(?!${name}(/|$))`,
        message: '다른 모듈의 내부를 import 할 수 없습니다. 공유할 것은 core 로 올리세요.',
      },
      { regex: '^@/shell(/|$)', message: '모듈은 shell 을 import 할 수 없습니다.' },
    ),
  })),
  {
    files: ['src/shell/**/*.{ts,tsx}'],
    rules: boundary({
      regex: '^@/apps/(?![^/]+/routes(\\.tsx)?$)',
      message: 'shell 은 각 모듈의 routes.tsx 만 import 합니다.',
    }),
  },
)
