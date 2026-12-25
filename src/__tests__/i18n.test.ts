import { describe, it, expect } from 'vitest'
import i18n from '../i18n'
import en from '../i18n/en.json'
import es from '../i18n/es.json'

const listKeys = (value: object, prefix = ''): string[] =>
    Object.entries(value).flatMap(([key, item]) =>
        typeof item === 'object' ? listKeys(item, `${prefix}${key}.`) : [`${prefix}${key}`]
    )

describe('translations', () => {
    it('should have the same keys in every language', () => {
        expect(listKeys(es).sort()).toEqual(listKeys(en).sort())
    })

    it.each([
        ['en', 1, 'loses 1 dose marked as taken'],
        ['en', 2, 'loses 2 doses marked as taken'],
        ['es', 1, 'se pierde 1 dosis marcada como tomada'],
        ['es', 2, 'se pierden 2 dosis marcadas como tomadas'],
    ])('should count the lost doses in %s for %i', (lng, count, text) => {
        expect(i18n.t('config.regenerateConfirm', { lng, count })).toContain(text)
    })
})
