import type {Subject, MultipleChoiceQuestion, LearningFilter} from '../../types';

export const COMMON_TOPICS: string[];
export interface ExamConfig {
    count: number;
    minutes: number;
    topicIds: string[];
    level: LearningFilter;
}
export interface ExamState {
    questions: MultipleChoiceQuestion[];
    answers: Record<string, number>;
    flags: string[];
    index: number;
    startedAt: number;
    deadline: number;
    submittedAt: number | null;
}
export type ExamAction = {type: 'answer' | 'goto'; index: number} | {type: 'clear' | 'flag' | 'tick'};
export interface ExamGrade {
    total: number;
    correct: number;
    wrong: number;
    blank: number;
    score: number;
    passed: boolean;
    rows: {question: MultipleChoiceQuestion; answer: number | null; status: 'correct' | 'wrong' | 'blank'}[];
    levels: Record<string, {correct: number; wrong: number; blank: number}>;
}
export function customPool(subjects: Subject[], topicIds?: string[], level?: LearningFilter): MultipleChoiceQuestion[];
export function buildOfficialExam(subjects: Subject[], rng?: () => number): MultipleChoiceQuestion[];
export function buildCustomExam(subjects: Subject[], config: ExamConfig, rng?: () => number): MultipleChoiceQuestion[];
export function startExam(questions: MultipleChoiceQuestion[], minutes: number, now?: number): ExamState;
export function remainingSeconds(exam: ExamState, now?: number): number;
export function submitExam(exam: ExamState, now?: number): ExamState;
export function updateExam(exam: ExamState, action: ExamAction, now?: number): ExamState;
export function gradeExam(exam: ExamState): ExamGrade;
