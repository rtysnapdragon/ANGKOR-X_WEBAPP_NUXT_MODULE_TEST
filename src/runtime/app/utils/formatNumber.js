// utils/formatNumber.js

const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩']
const ENGLISH_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
// ---------- numerals ----------
// en: 0-9 (international) | km: ០-៩ | zh: 1-2 digits read positionally (十一, 二十, 五), 3+ digit-by-digit (二〇二六)
const ZH_DIGITS = [...'〇一二三四五六七八九']

function getLocale() {
  const locale = useCookie('i18n_redirected')
  return locale.value === 'km' ? 'km' : 'en'
}

export function toKhmerNumber(value){
  return String(value).replace(/\d/g, d => KHMER_DIGITS[Number(d)])
}

export function toEnglishNumber(value) {
  return value.replace(/[០-៩]/g, d => {
    return ENGLISH_DIGITS[KHMER_DIGITS.indexOf(d)]
  })
}

export const toChineseNumber = text =>
  String(text).replace(/\d+/g, (s, i, all) => {
    if (s.length > 2) return [...s].map(d => ZH_DIGITS[d]).join('')
    const n = Number(s)
    // zero-padded time parts keep 〇 (〇五); in 月/日/年 context the pad is dropped (五月)
    if (s.length === 2 && s[0] === '0' && !/[年月日]/.test(all[i + 2])) return '〇' + ZH_DIGITS[n]
    if (n < 10) return ZH_DIGITS[n]
    const [tens, ones] = [Math.floor(n / 10), n % 10]
    return (tens > 1 ? ZH_DIGITS[tens] : '') + '十' + (ones ? ZH_DIGITS[ones] : '')
  })


export function containsKhmerNumber(value) {
  return /[០-៩]/.test(value)
}

export function containsEnglishNumber(value) {
  return /\d/.test(value)
}

export function translateNumber(value) {
  return getLocale() === 'km'
    ? toKhmerNumber(value)
    : toEnglishNumber(String(value))
}

export default function formatNumber(
  value,
  options,
) {
  const locale = getLocale()

  const formatted = new Intl.NumberFormat(
    locale === 'km' ? 'km-KH' : 'en-US',
    options
  ).format(value)

  return locale === 'km'
    ? toKhmerNumber(formatted)
    : formatted
}


/* Usage
formatNumber(1234567)
// Khmer: ១.២៣៤.៥៦៧
// English: 1,234,567

formatNumber(1234.56, {
  minimumFractionDigits: 2
})

translateNumber(2025)
// Khmer: ២០២៥
// English: 2025

*/