import {describe, expect, it} from 'vitest';
import type {Subject} from '../../types';
import {hasBundledSubjects, missingBundledSubjects} from './bundledBank';

const subject = (id: string): Subject => ({id, name: id, topics: []});
const professional = subject('indoor-wiring-c');
const common = subject('indoor-wiring-common-116');

describe('mobile bundled bank', () => {
    it('adds both subjects for a fresh profile', () => {
        expect(missingBundledSubjects([], [professional, common])).toEqual([professional, common]);
    });
    it('preserves existing edited bank and imports only missing subject', () => {
        const edited = {...professional, name: 'custom name'};
        expect(missingBundledSubjects([edited], [professional, common])).toEqual([common]);
        expect(edited.name).toBe('custom name');
    });
    it('does not import unrelated samples or overwrite both installed banks', () => {
        expect(missingBundledSubjects([professional, common], [professional, common, subject('other')])).toEqual([]);
        expect(hasBundledSubjects([professional, common])).toBe(true);
        expect(hasBundledSubjects([professional])).toBe(false);
    });
});
