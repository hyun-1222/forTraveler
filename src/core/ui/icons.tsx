import type { SVGProps } from 'react'

/** 탭바 등에서 쓰는 단순 선 아이콘 (24×24, currentColor) */
function Svg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  )
}

export const HomeIcon = () => (
  <Svg>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V20h14V9.5" />
    <path d="M10 20v-5h4v5" />
  </Svg>
)

export const ReceiptIcon = () => (
  <Svg>
    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
    <path d="M9 8h6M9 12h6M9 16h3" />
  </Svg>
)

export const PlaneIcon = () => (
  <Svg>
    <path d="M10.5 13.5 3 11l1.5-1.5 7.5 1L16.5 6a2 2 0 0 1 3 3L15 13.5l1 7.5-1.5 1.5-2.5-7.5" />
    <path d="M7 17l-2 2" />
  </Svg>
)

export const WalletIcon = () => (
  <Svg>
    <path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1z" />
    <path d="M4 7V6a2 2 0 0 1 2-2h10v3" />
    <circle cx="16" cy="13.5" r="1" />
  </Svg>
)

export const GearIcon = () => (
  <Svg>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Svg>
)

export const CloseIcon = () => (
  <Svg>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
)

export const ChevronDownIcon = () => (
  <Svg width="20" height="20">
    <path d="m6 9 6 6 6-6" />
  </Svg>
)

export const CheckIcon = () => (
  <Svg width="20" height="20" strokeWidth="2.4">
    <path d="m5 12 5 5 9-10" />
  </Svg>
)

export const SearchIcon = () => (
  <Svg width="20" height="20">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
)

export const ChevronLeftIcon = () => (
  <Svg>
    <path d="m15 5-7 7 7 7" />
  </Svg>
)

export const ChevronRightIcon = () => (
  <Svg width="20" height="20">
    <path d="m9 6 6 6-6 6" />
  </Svg>
)

export const ArrowUpIcon = () => (
  <Svg width="20" height="20">
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Svg>
)

export const ArrowDownIcon = () => (
  <Svg width="20" height="20">
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Svg>
)

export const PlusIcon = () => (
  <Svg width="20" height="20">
    <path d="M12 5v14M5 12h14" />
  </Svg>
)
