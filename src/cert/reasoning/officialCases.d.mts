import type {Question} from '../../types';
import type {Problem} from './engine.mjs';
export const officialCases: (Problem & {
    id: string;
    prompt: string;
    choices: string[];
    answerIndex: number;
    expected: number;
    note?: string;
})[];
export function contractForQuestion(question: Question): (Problem & {note?: string}) | null;
