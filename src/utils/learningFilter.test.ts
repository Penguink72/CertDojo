import {describe, expect, it} from 'vitest';
import {getActiveQuestions} from './quizLogic';
import {validateSubjects} from './importValidation';
import {indoorWiringStageTopics} from '../cert/studyFilters/stages';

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

describe('indoor wiring stages', () => {
    it('does not include unrelated common topics in any stage', () => {
        const subject = {
            id: 's',
            name: 'S',
            topics: [
                '00700-03',
                '00700-11',
                '00700-08',
                '00700-04',
                '00700-15',
                '00700-13',
                '00700-01',
                '90006-01'
            ].map((id) => ({id, name: id, questions: []}))
        };
        expect(indoorWiringStageTopics(subject, 1)).toEqual(['00700-03', '00700-11', '00700-08']);
        expect(indoorWiringStageTopics(subject, 2)).toEqual(['00700-04', '00700-15', '00700-13']);
        expect(indoorWiringStageTopics(subject, 3)).toEqual(['00700-01']);
    });
});
