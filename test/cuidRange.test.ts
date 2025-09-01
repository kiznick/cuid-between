import { generateCuidBetween, isCuidBetween } from '../src/index'

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz'
const alphaRe = /^[0-9a-z]+$/

function withStubbedRandom<T>(seq: number[] | number, fn: () => T): T {
    const original = Math.random
    let i = 0
    Math.random =
        typeof seq === 'number'
            ? () => seq
            : () => {
                const v = seq[i % seq.length]
                i++
                return v
            }
    try {
        return fn()
    } finally {
        Math.random = original
    }
}

describe('generateCuidBetween / isCuidBetween (sync)', () => {
    test('equal bounds (valid) → returns same inclusive check', () => {
        expect(generateCuidBetween('0a', '0a')).toBe('0a')
        expect(isCuidBetween('0a', '0a', '0a')).toBe(true)
        expect(isCuidBetween('0b', '0a', '0a')).toBe(false)
    })

    test('equal bounds (invalid chars) → throws', () => {
        expect(() => generateCuidBetween('a$', 'a$')).toThrow(/Invalid CUID/)
        expect(() => isCuidBetween('a$', 'a$', 'a$')).toThrow(/Invalid CUID/)
    })

    test('reversed lexical range "b" .. "a9" → throws', () => {
        expect(() => generateCuidBetween('b', 'a9')).toThrow(/Invalid CUID range/)
    })

    test('start length > end length → throws', () => {
        expect(() => generateCuidBetween('10', '9')).toThrow(/Invalid CUID range/)
    })

    test('invalid boundary characters → throws', () => {
        expect(() => generateCuidBetween('0$', '1z')).toThrow(/Invalid CUID/)
        expect(() => isCuidBetween('10', '0$', '1z')).toThrow(/Invalid CUID/)
    })

    test('invalid characters in cuid argument (isCuidBetween) → throws', () => {
        expect(() => isCuidBetween('1$', '10', '1z')).toThrow(/Invalid CUID/)
    })

    test('shared prefix is respected (first char fixed when equal)', () => {
        const v = generateCuidBetween('0a', '0c')
        expect(v.length).toBe(2)
        expect(v[0]).toBe('0')
        expect(alphaRe.test(v)).toBe(true)
        expect(isCuidBetween(v, '0a', '0c')).toBe(true)
    })

    test('inclusive lower bound is reachable', () => {
        const v = withStubbedRandom(0, () => generateCuidBetween('0a', '0c'))
        expect(v).toBe('0a')
        expect(isCuidBetween(v, '0a', '0c')).toBe(true)
    })

    test('inclusive upper bound is reachable', () => {
        const almostOne = 0.999999
        const v = withStubbedRandom(almostOne, () => generateCuidBetween('0a', '0c'))
        expect(v).toBe('0c')
        expect(isCuidBetween(v, '0a', '0c')).toBe(true)
    })

    test('differing lengths: pads extremes after matching prefix', () => {
        const v = generateCuidBetween('1', '1zz')
        expect(v.length).toBe(3)
        expect(v.startsWith('1')).toBe(true)
        expect(alphaRe.test(v)).toBe(true)
        expect(isCuidBetween(v, '1', '1zz')).toBe(true)
    })

    test('range over full alphabet at a position still yields in-range strings', () => {
        const start = 'cmf0ttuf10006m6o0qxcuwy11'
        const end = 'cmf0ttva50017m6o01f7aftjm'

        for (let i = 0; i < 200; i++) {
            const v = generateCuidBetween(start, end)
            expect(alphaRe.test(v)).toBe(true)
            expect(isCuidBetween(v, start, end)).toBe(true)
        }
    })

    test('multi-position tight range preserves fixed prefix', () => {
        const v = generateCuidBetween('ab0', 'abz')
        expect(v.slice(0, 2)).toBe('ab')
        expect(isCuidBetween(v, 'ab0', 'abz')).toBe(true)
    })

    test('throws if any step would require an empty per-position range', () => {
        expect(() => generateCuidBetween('2b', '2a9')).toThrow(/Invalid CUID range/)
    })

    test('produced strings are always within the alphabet', () => {
        const v = generateCuidBetween('000', 'zzz')
        expect(alphaRe.test(v)).toBe(true)
        for (const ch of v) {
            expect(ALPHABET.includes(ch)).toBe(true)
        }
    })
})