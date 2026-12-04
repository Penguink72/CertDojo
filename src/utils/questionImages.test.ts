import {describe, expect, it} from 'vitest';
import {validateSubjects} from './importValidation';
import {isEmbeddedImage, validChoiceImages} from './questionImages';

const png = 'data:image/png;base64,iVBORw0KGgo=';
const subject = (images: unknown) => ({
    id: 's',
    name: 'S',
    topics: [
        {
            id: 't',
            name: 'T',
            questions: [
                {
                    id: 'q',
                    type: 'multiple_choice',
                    prompt: 'Q',
                    choices: ['A', 'B'],
                    answerIndex: 1,
                    promptImages: [png],
                    choiceImages: images
                }
            ]
        }
    ]
});

describe('embedded question images', () => {
    it('preserves prompt and choice images through JSON import', () => {
        const q = validateSubjects(JSON.parse(JSON.stringify(subject([null, png]))))[0].topics[0].questions[0];
        expect(q).toMatchObject({promptImages: [png], choiceImages: [null, png], answerIndex: 1});
    });

    it('rejects misaligned or unsafe images', () => {
        expect(() => validateSubjects(subject([png]))).toThrow();
        expect(() => validateSubjects(subject(['javascript:alert(1)', null]))).toThrow();
        expect(validChoiceImages([png, null], 2)).toBe(true);
        expect(isEmbeddedImage('data:image/svg+xml;base64,AAAA')).toBe(false);
    });
});
