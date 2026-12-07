import type {Subject} from '../../types';
import {validateSubjects} from '../../utils/importValidation';

const BASE = `${import.meta.env.BASE_URL}banks/indoor-wiring-c/`;
export type BankProgress = (done: number, total: number) => void;

/** Release builds contain one verified, self-contained bank. No upstream requests from the phone. */
export async function prepareIndoorWiringBank(onProgress: BankProgress): Promise<Subject[]> {
    onProgress(0, 1);
    const response = await fetch(BASE + 'offline.json');
    if (!response.ok) throw new Error('完整題庫尚未打包，請先執行 npm run prepare:bank');
    const subjects = validateSubjects(await response.json());
    const professional = subjects.find((s) => s.id === 'indoor-wiring-c');
    const common = subjects.find((s) => s.id === 'indoor-wiring-common-116');
    const questions = subjects.flatMap((s) => s.topics.flatMap((t) => t.questions));
    if (
        subjects.length !== 2 ||
        professional?.topics.flatMap((t) => t.questions).length !== 618 ||
        common?.topics.flatMap((t) => t.questions).length !== 400 ||
        questions.length !== 1018 ||
        new Set(questions.map((q) => q.id)).size !== 1018 ||
        questions.filter(
            (q) =>
                q.promptImages?.length ||
                ((q.type === 'multiple_choice' || q.type === 'multiple_answer') && q.choiceImages?.some(Boolean))
        ).length !== 69
    ) {
        throw new Error('題庫數量或原圖不完整');
    }
    onProgress(1, 1);
    return subjects;
}
