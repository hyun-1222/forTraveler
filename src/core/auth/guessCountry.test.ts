import { describe, expect, it } from 'vitest'
import { guessCountry } from './guessCountry'

describe('기본 국가 추정', () => {
  it('브라우저 주 언어의 지역: ko-KR → KR', () => {
    expect(guessCountry({ languages: ['ko-KR', 'en-US'], timeZone: 'America/New_York' })).toBe('KR')
  })

  it('한국어 Chrome 기본값 [ko, en-US, en] + 서울 → KR (두 번째 언어 en-US 를 보지 않는다)', () => {
    expect(guessCountry({ languages: ['ko', 'en-US', 'en'], timeZone: 'Asia/Seoul' })).toBe('KR')
  })

  it('한국어 Chrome 기본값인데 시간대를 모를 때도 KR (주 언어로 추정)', () => {
    expect(guessCountry({ languages: ['ko', 'en-US', 'en'], timeZone: 'Etc/UTC' })).toBe('KR')
    expect(guessCountry({ languages: ['ko', 'en-US', 'en'], timeZone: null })).toBe('KR')
  })

  it('스크립트가 있는 언어 태그: zh-Hant-TW → TW', () => {
    expect(guessCountry({ languages: ['zh-Hant-TW'] })).toBe('TW')
  })

  it('주 언어에 지역이 없으면 언어보다 시간대를 먼저: ko + Asia/Tokyo → JP', () => {
    expect(guessCountry({ languages: ['ko'], timeZone: 'Asia/Tokyo' })).toBe('JP')
    expect(guessCountry({ languages: [], timeZone: 'Asia/Seoul' })).toBe('KR')
  })

  it('주 언어에 지역이 있으면 시간대보다 우선: en-GB + Asia/Seoul → GB', () => {
    expect(guessCountry({ languages: ['en-GB'], timeZone: 'Asia/Seoul' })).toBe('GB')
  })

  it('숫자 지역(es-419)은 국가가 아니므로 시간대로', () => {
    expect(guessCountry({ languages: ['es-419'], timeZone: 'America/Mexico_City' })).toBe('MX')
  })

  it('아무것도 모르면 null', () => {
    expect(guessCountry({ languages: [], timeZone: null })).toBeNull()
    expect(guessCountry({ languages: ['zz-invalid!!'], timeZone: 'Etc/UTC' })).toBeNull()
  })
})
