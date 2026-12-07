import type {Subject} from '../../types';

export const BUNDLED_SUBJECT_IDS = ['indoor-wiring-c', 'indoor-wiring-common-116'] as const;

/** Only add missing subjects. Never replace user-edited subjects or their progress on launch. */
export function missingBundledSubjects(existing: Subject[], bundled: Subject[]): Subject[] {
    const present = new Set(existing.map((s) => s.id));
    return bundled.filter((s) => BUNDLED_SUBJECT_IDS.some((id) => id === s.id) && !present.has(s.id));
}

export function hasBundledSubjects(subjects: Subject[]): boolean {
    return BUNDLED_SUBJECT_IDS.every((id) => subjects.some((subject) => subject.id === id));
}
