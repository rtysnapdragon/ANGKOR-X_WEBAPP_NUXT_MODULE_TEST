// utils/formatDateDiff.js - self-contained (rdate.js untouched; only its DATE_FORMAT is read)
import { format as fnsFormat, getISODay, getMonth, parseISO, isValid } from 'date-fns'
import { DATE_FORMATS as RDATE_FORMATS } from './rdate'
import { toKhmerNumber } from './formatNumber'
import { getMonth as monthName, getDayOfWeek as dayName } from '../helpers/str'
import helper from './helper'
import { toChineseNumber } from './formatNumber'

export const DATE_FORMAT = {
  default: { date: true, time: true },
  datetime: { date: true, time: true },
  date: { date: true, time: false },
  time: { date: false, time: true },
  full: { date: true, time: true },

  years: { units: ['years'] },
  months: { units: ['months'] },
  days: { units: ['days'] },
  hours: { units: ['hours'] },
  minutes: { units: ['minutes'] },
  seconds: { units: ['seconds'] },
}

const UNIT_PATTERNS = { years: 'yyyy', months: 'MMMM', days: 'dd', hours: 'HH', minutes: 'mm', seconds: 'ss' }

const shapeToPattern = ({ date = true, time = true, units } = {}) =>
  units?.length ? units.map(u => UNIT_PATTERNS[u]).filter(Boolean).join(' ') || 'datetimeFull'
    : date && time ? 'datetimeFull'
      : date ? 'dateFull'
        : time ? 'time12'
          : 'datetimeFull'

// ---------- language: km | en | zh ----------
const LANGS = ['en', 'km', 'zh']

const resolveLang = (lang) => {
  const sources = [
    () => lang,
    () => helper().config.lang,
    () => useNuxtApp().$i18n.locale.value,
    () => useCookie('i18n_redirected').value,
  ]
  for (const get of sources) {
    try {
      const l = String(get() ?? '').split('-')[0]
      if (LANGS.includes(l)) return l
    } catch { /* source unavailable in this context */ }
  }
  return 'en'
}

// ---------- numerals ----------
// en: 0-9 (international) | km: ០-៩ | zh: 1-2 digits read positionally (十一, 二十, 五), 3+ digit-by-digit (二〇二六)
const ZH_DIGITS = [...'〇一二三四五六七八九']

// export const _toChineseNumber = text =>
//   String(text).replace(/\d+/g, (s, i, all) => {
//     if (s.length > 2) return [...s].map(d => ZH_DIGITS[d]).join('')
//     const n = Number(s)
//     // zero-padded time parts keep 〇 (〇五); in 月/日/年 context the pad is dropped (五月)
//     if (s.length === 2 && s[0] === '0' && !/[年月日]/.test(all[i + 2])) return '〇' + ZH_DIGITS[n]
//     if (n < 10) return ZH_DIGITS[n]
//     const [tens, ones] = [Math.floor(n / 10), n % 10]
//     return (tens > 1 ? ZH_DIGITS[tens] : '') + '十' + (ones ? ZH_DIGITS[ones] : '')
//   })

const NUMERALS = { en: s => s, km: toKhmerNumber, zh: toChineseNumber }

// ---------- 12-hour day periods (km | zh) ----------
// period 'day' (default): [from hour, label], a label lasts until the next entry. period 'ampm': plain AM/PM.
const DAY_PERIODS = {
  km: [[0, 'យប់'], [5, 'ព្រឹក'], [12, 'ថ្ងៃត្រង់'], [13, 'រសៀល'], [18, 'ល្ងាច'], [20, 'យប់']],
  zh: [[0, '凌晨'], [5, '早上'], [8, '上午'], [12, '中午'], [13, '下午'], [19, '晚上']],
}
const AM_PM = { km: ['ព្រឹក', 'ល្ងាច'], zh: ['上午', '下午'] }

const periodLabel = (hour, lang, period) =>
  period === 'ampm' ? AM_PM[lang][hour < 12 ? 0 : 1] : DAY_PERIODS[lang].findLast(([from]) => hour >= from)[1]

// ---------- rendering ----------
// Localized tokens: dddd/EEEE ddd/EEE mmmm/MMMM mmm/MMM, and a..aaaaa / B..BBBBB (km, zh only; en keeps AM/PM)
const LOCALIZED = /(?<![A-Za-z])(EEEE|EEE|dddd|ddd|MMMM|MMM|mmmm|mmm|a{1,5}|B{1,5})(?![A-Za-z])/g
const TIME_THEN_PERIOD = /((?<![A-Za-z])[hH]{1,2}(?::m{1,2}(?::s{1,2})?)?)\s*(a{1,5})(?![A-Za-z])/
const isPeriod = t => t[0] === 'a' || t[0] === 'B'

const localizedToken = (token, date, lang, period) => {
  if (isPeriod(token)) return periodLabel(date.getHours(), lang, period)
  const isDay = token[0] === 'E' || token[0] === 'd'
  const full = isDay ? dayName(getISODay(date), lang) : monthName(getMonth(date) + 1, lang)
  return token.length === 3 && lang === 'en' ? full.slice(0, 3) : full
}

// quote custom tokens so date-fns keeps them literal, swap in translated text, then localize digits
const render = (date, pattern, lang, period) => {
  if (lang === 'zh') pattern = pattern.replace(TIME_THEN_PERIOD, '$2 $1') // 下午 03:12 (period leads the time)
  const quoted = pattern.replace(LOCALIZED, t => (isPeriod(t) && lang === 'en' ? t : `'§${t}§'`))
  return NUMERALS[lang](
    fnsFormat(date, quoted).replace(/§(\w+)§/g, (_, t) => localizedToken(t, date, lang, period)),
  )
}

// ---------- input safety ----------
const isBlank = v => v == null || (typeof v === 'string' && !v.trim())

const show = (v) => {
  try { return typeof v === 'string' ? JSON.stringify(v) : String(v) } catch { return typeof v }
}

/** Date | ms timestamp | ISO string -> valid Date, else null */
const toDate = (v) => {
  const d = v instanceof Date ? v
    : typeof v === 'number' && Number.isFinite(v) ? new Date(v)
      : typeof v === 'string' && /\d/.test(v) && !/^\d+$/.test(v.trim()) ? parseISO(v.trim())
        : null
  return d && isValid(d) ? d : null
}

const seen = new Set()
const warn = (message, notify) => {
  console.warn(`[formatDateDiff] ${message}`)
  if (!notify || import.meta.server || seen?.has(message)) return // dedupe: lists render many rows
  seen.add(message)
  try {
    const toast = useToast() // resolve synchronously (needs Nuxt context)
    queueMicrotask(() => // never mutate toast state during render
      toast.add({ title: 'formatDateDiff', description: message, color: 'warning', icon: 'i-lucide-triangle-alert' }),
    )
  } catch { /* toast unavailable */ }
}

/**
 * @param {Date|number|string|null|undefined} d
 * @param {string|object} [format='default']  shape key, { date, time, units }, rdate key or raw pattern
 * @param {{ fallback?: string, notify?: boolean, lang?: 'en'|'km'|'zh', period?: 'day'|'ampm' }} [options]
 *   notify: toast on misuse (default dev only) | period: km/zh 12-hour label, 'day' (night/morning/…) or 'ampm'
 */
export default (d, format = 'default', { fallback = '', notify = import.meta.dev, lang, period = 'day' } = {}) => {
  const date = isBlank(d) ? null : toDate(d)
  if (!isBlank(d) && !date) warn(`Invalid date value: ${show(d)}`, notify)

  let pattern = shapeToPattern(DATE_FORMAT.default)
  if (typeof format === 'string') pattern = Object.hasOwn(DATE_FORMAT, format) ? shapeToPattern(DATE_FORMAT[format]) : format
  else if (format && typeof format === 'object') pattern = shapeToPattern(format)
  else warn(`Invalid format: ${show(format)}`, notify)

  const run = (p) => {
    if (!date) return fallback
    try {
      return render(date, Object.hasOwn(RDATE_FORMATS, p) ? RDATE_FORMATS[p] : p, resolveLang(lang), period)
    } catch (e) {
      warn(`Invalid format pattern ${show(p)}: ${e.message}`, notify)
      return fallback
    }
  }

  const result = run(pattern)

  return {
    value: result,
    format: (p = pattern) => run(p),
    toString: () => result,
    valueOf: () => result,
    [Symbol.toPrimitive]: () => result,
  }
}