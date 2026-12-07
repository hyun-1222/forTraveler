import type { FieldErrors, FieldValues } from 'react-hook-form'

/** 화면 위에서부터 순서대로 첫 번째 오류 문구 (저장 버튼 옆 사유 표시용) */
export function firstErrorMessage<T extends FieldValues>(errors: FieldErrors<T>, order: readonly (keyof T & string)[]): string | null {
  for (const key of order) {
    const message = errors[key]?.message
    if (typeof message === 'string' && message) return message
  }
  return null
}
