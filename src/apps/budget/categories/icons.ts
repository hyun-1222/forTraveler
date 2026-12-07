/**
 * 카테고리 아이콘. DB 에는 이름(icon 컬럼)만 저장하고, 화면은 이 표로 그린다.
 * 아이콘 모양을 바꿔도(이모지 → SVG 등) 저장된 데이터는 그대로 둘 수 있다.
 */
export const CATEGORY_ICONS = {
  hotel: { emoji: '🏨', label: '숙소' },
  food: { emoji: '🍽️', label: '식사' },
  transport: { emoji: '🚆', label: '교통' },
  ticket: { emoji: '🎟️', label: '입장권' },
  activity: { emoji: '🏄', label: '액티비티' },
  shopping: { emoji: '🛍️', label: '쇼핑' },
  etc: { emoji: '📦', label: '기타' },
  prep: { emoji: '🧳', label: '여행준비' },
  cafe: { emoji: '☕', label: '카페' },
  drink: { emoji: '🍺', label: '술' },
  snack: { emoji: '🍦', label: '간식' },
  gift: { emoji: '🎁', label: '선물' },
  health: { emoji: '💊', label: '약·병원' },
  phone: { emoji: '📱', label: '통신' },
  laundry: { emoji: '🧺', label: '세탁' },
  tip: { emoji: '💵', label: '팁' },
  car: { emoji: '🚗', label: '렌터카' },
  flight: { emoji: '✈️', label: '항공' },
  beauty: { emoji: '💄', label: '미용' },
  photo: { emoji: '📷', label: '사진' },
  culture: { emoji: '🎭', label: '공연' },
  insurance: { emoji: '🛡️', label: '보험' },
  fee: { emoji: '🧾', label: '수수료' },
  donation: { emoji: '🙏', label: '헌금' },
} as const satisfies Record<string, { emoji: string; label: string }>

export type CategoryIconName = keyof typeof CATEGORY_ICONS

export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS) as CategoryIconName[]

export function isCategoryIconName(v: unknown): v is CategoryIconName {
  return typeof v === 'string' && Object.hasOwn(CATEGORY_ICONS, v)
}

/** 아이콘 이름 → 이모지. 모르는 이름이면 기본 모양 */
export function categoryIconEmoji(icon: string | null | undefined): string {
  return isCategoryIconName(icon) ? CATEGORY_ICONS[icon].emoji : '🏷️'
}
