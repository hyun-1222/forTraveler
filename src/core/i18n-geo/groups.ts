/**
 * 국가 그룹 배정 (PRD '공통 규칙' > 국가 그룹핑 기준).
 *
 * 대그룹 5개 > 소그룹 16개. ISO 3166-1 의 모든 국가·지역은 정확히 한 소그룹에 들어간다.
 * 소그룹 안의 순서가 선택기의 표시 순서이므로 여행자가 많이 찾는 나라를 앞에 둔다.
 * PRD 표에 없는 나라는 지리적으로·여행 동선상 가까운 소그룹에 넣었다.
 * 그룹 배정을 바꿀 때는 이 파일만 고친다.
 */
export interface GeoSubgroup {
  subgroup_key: string
  subgroup_name: string
  country_codes: readonly string[]
}

export interface GeoGroup {
  group_key: string
  group_name: string
  subgroups: readonly GeoSubgroup[]
}

export const GEO_GROUPS: readonly GeoGroup[] = [
  {
    group_key: 'asia',
    group_name: '아시아',
    subgroups: [
      {
        subgroup_key: 'northeast_asia',
        subgroup_name: '동북아시아',
        country_codes: ['KR', 'JP', 'CN', 'TW', 'HK', 'MO', 'MN', 'KP'],
      },
      {
        subgroup_key: 'southeast_asia',
        subgroup_name: '동남아시아',
        country_codes: ['TH', 'VN', 'PH', 'SG', 'MY', 'ID', 'KH', 'LA', 'MM', 'BN', 'TL'],
      },
      {
        subgroup_key: 'south_asia',
        subgroup_name: '남아시아',
        country_codes: ['IN', 'NP', 'LK', 'MV', 'BT', 'BD', 'PK', 'AF', 'IO'],
      },
      {
        subgroup_key: 'central_asia',
        subgroup_name: '중앙아시아',
        country_codes: ['KZ', 'UZ', 'KG', 'TJ', 'TM'],
      },
    ],
  },
  {
    group_key: 'europe',
    group_name: '유럽',
    subgroups: [
      {
        subgroup_key: 'western_europe',
        subgroup_name: '서유럽',
        country_codes: ['GB', 'FR', 'DE', 'CH', 'NL', 'BE', 'AT', 'IE', 'LU', 'MC', 'LI', 'GG', 'JE', 'IM'],
      },
      {
        subgroup_key: 'southern_europe',
        subgroup_name: '남유럽',
        country_codes: [
          'IT', 'ES', 'PT', 'GR', 'HR', 'MT', 'CY', 'SI', 'VA', 'SM', 'AD', 'GI',
          'ME', 'AL', 'BA', 'RS', 'MK',
        ],
      },
      {
        subgroup_key: 'northern_europe',
        subgroup_name: '북유럽',
        country_codes: ['NO', 'SE', 'FI', 'DK', 'IS', 'FO', 'GL', 'AX', 'SJ'],
      },
      {
        subgroup_key: 'eastern_europe',
        subgroup_name: '동유럽',
        country_codes: [
          'CZ', 'PL', 'HU', 'RO', 'EE', 'GE', 'SK', 'BG', 'LV', 'LT',
          'UA', 'BY', 'MD', 'RU', 'AM', 'AZ',
        ],
      },
    ],
  },
  {
    group_key: 'americas',
    group_name: '미주',
    subgroups: [
      {
        subgroup_key: 'north_america',
        subgroup_name: '북미',
        country_codes: ['US', 'CA', 'PM'],
      },
      {
        subgroup_key: 'central_america_caribbean',
        subgroup_name: '중미·카리브',
        country_codes: [
          'MX', 'CU', 'CR', 'DO', 'PA', 'GT', 'BZ', 'SV', 'HN', 'NI',
          'JM', 'BS', 'PR', 'HT', 'BB', 'TT', 'AW', 'CW', 'SX', 'BQ',
          'KY', 'TC', 'BM', 'VG', 'VI', 'AI', 'AG', 'DM', 'GD', 'KN',
          'LC', 'VC', 'MS', 'BL', 'MF', 'GP', 'MQ',
        ],
      },
      {
        subgroup_key: 'south_america',
        subgroup_name: '남미',
        country_codes: [
          'BR', 'AR', 'PE', 'CL', 'BO', 'CO', 'EC', 'UY', 'PY', 'VE',
          'GY', 'SR', 'GF', 'FK', 'GS', 'AQ',
        ],
      },
    ],
  },
  {
    group_key: 'oceania',
    group_name: '대양주',
    subgroups: [
      {
        subgroup_key: 'australia_new_zealand',
        subgroup_name: '호주·뉴질랜드',
        country_codes: ['AU', 'NZ', 'NF', 'CX', 'CC', 'HM'],
      },
      {
        subgroup_key: 'pacific_islands',
        subgroup_name: '괌·사이판·남태평양',
        country_codes: [
          'GU', 'MP', 'FJ', 'PW', 'NC', 'PF', 'WS', 'TO', 'VU', 'CK',
          'PG', 'SB', 'FM', 'MH', 'KI', 'NR', 'TV', 'AS', 'WF', 'NU',
          'TK', 'PN', 'UM',
        ],
      },
    ],
  },
  {
    group_key: 'middle_east_africa',
    group_name: '중동·아프리카',
    subgroups: [
      {
        subgroup_key: 'middle_east',
        subgroup_name: '중동',
        country_codes: [
          'AE', 'QA', 'SA', 'OM', 'TR', 'IL', 'JO', 'BH', 'KW', 'LB',
          'PS', 'IQ', 'IR', 'SY', 'YE',
        ],
      },
      {
        subgroup_key: 'north_africa',
        subgroup_name: '북아프리카',
        country_codes: ['EG', 'MA', 'TN', 'DZ', 'LY', 'SD', 'EH'],
      },
      {
        subgroup_key: 'sub_saharan_africa',
        subgroup_name: '중남부 아프리카',
        country_codes: [
          'ZA', 'KE', 'TZ', 'NA', 'MU', 'SC', 'MG', 'BW', 'ZW', 'ZM',
          'ET', 'UG', 'RW', 'GH', 'NG', 'SN', 'CI', 'CM', 'CV', 'RE',
          'YT', 'KM', 'MZ', 'MW', 'AO', 'LS', 'SZ', 'BI', 'CD', 'CG',
          'CF', 'GA', 'GQ', 'ST', 'TD', 'NE', 'ML', 'BF', 'MR', 'GM',
          'GN', 'GW', 'SL', 'LR', 'TG', 'BJ', 'DJ', 'ER', 'SO', 'SS',
          'SH', 'TF', 'BV',
        ],
      },
    ],
  },
]

export interface CountryGroupInfo {
  group_key: string
  group_name: string
  subgroup_key: string
  subgroup_name: string
}

const GROUP_BY_COUNTRY: ReadonlyMap<string, CountryGroupInfo> = new Map(
  GEO_GROUPS.flatMap((g) =>
    g.subgroups.flatMap((s) =>
      s.country_codes.map((code) => [
        code,
        { group_key: g.group_key, group_name: g.group_name, subgroup_key: s.subgroup_key, subgroup_name: s.subgroup_name },
      ] as const),
    ),
  ),
)

/** 국가가 속한 대그룹·소그룹. 배정되지 않은 코드면 undefined. */
export function groupOfCountry(country_code: string): CountryGroupInfo | undefined {
  return GROUP_BY_COUNTRY.get(country_code)
}

/** 국가 코드의 그룹 내 표시 순서 (그룹·소그룹·소그룹 안 순서로 정렬). */
const ORDER_BY_COUNTRY: ReadonlyMap<string, number> = new Map(
  GEO_GROUPS.flatMap((g) => g.subgroups.flatMap((s) => s.country_codes)).map((code, i) => [code, i] as const),
)

export function countryDisplayOrder(country_code: string): number {
  return ORDER_BY_COUNTRY.get(country_code) ?? Number.MAX_SAFE_INTEGER
}
