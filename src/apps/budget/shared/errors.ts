import { ConflictError, NotFoundError } from '@/core/data'

/** 가계부 규칙 위반 (예: 기본 지갑 삭제). message 는 화면에 그대로 보여줄 한국어 문장 */
export class BudgetRuleError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BudgetRuleError'
  }
}

/** 어떤 오류든 화면에 보여줄 한국어 문장으로 */
export function budgetErrorMessage(error: unknown): string {
  if (error instanceof BudgetRuleError) return error.message
  if (error instanceof ConflictError) return '그 사이 다른 곳에서 바뀌었어요. 화면을 새로 보고 다시 시도해 주세요.'
  if (error instanceof NotFoundError) return '이미 지워졌거나 찾을 수 없는 항목이에요.'
  return '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'
}
