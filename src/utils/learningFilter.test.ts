import {describe, expect, it} from 'vitest';
import {getActiveQuestions} from './quizLogic';
import {validateSubjects} from './importValidation';

describe('learning filters', () => {
    const subject = validateSubjects({
        id: 's',
        name: 'S',
        topics: [
            {
                id: 'a',
                name: 'A',
                questions: [
                    {id: 'q1', type: 'true_false', prompt: 'Q1', answer: true, learningLevel: 'L1'},
                    {id: 'q2', type: 'true_false', prompt: 'Q2', answer: true, learningLevel: 'L2'}
                ]
            },
            {
                id: 'b',
                name: 'B',
                questions: [
                    {id: 'q3', type: 'true_false', prompt: 'Q3', answer: true, learningLevel: 'L1'},
                    {id: 'q4', type: 'true_false', prompt: 'Q4', answer: true}
                ]
            }
        ]
    })[0];

    it('combines chapter and level without duplicating questions', () => {
        expect(getActiveQuestions(subject, [], 'L1').map((q) => q.id)).toEqual(['q1', 'q3']);
        expect(getActiveQuestions(subject, ['a'], 'L1').map((q) => q.id)).toEqual(['q1']);
        expect(getActiveQuestions(subject, [], 'unclassified').map((q) => q.id)).toEqual(['q4']);
        expect(getActiveQuestions(subject, []).length).toBe(4);
    });
});
