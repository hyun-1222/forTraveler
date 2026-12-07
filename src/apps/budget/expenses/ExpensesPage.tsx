import { EmptyState, Page } from '@/core/ui'

export default function ExpensesPage() {
  return (
    <Page title="지출">
      <EmptyState title="지출 목록">지출 등록·필터·일괄 등록이 여기에 나와요. (6단계)</EmptyState>
    </Page>
  )
}
