import test from 'node:test';
import assert from 'node:assert/strict';
import {convertQuestion, makeSubject} from './import-levelup.mjs';
import {readFile} from 'node:fs/promises';

const fixture = {
    id: 'q1',
    section: 't1',
    kind: 'single',
    prompt: '題目',
    options: ['A', 'B', 'C', 'D'],
    answers: [3]
};
const image = async (path) => path;
test('one-based answer, unchanged options and ID', async () => {
    const result = await convertQuestion(fixture, image);
    assert.equal(result.answerIndex, 2);
    assert.deepEqual(result.choices, fixture.options);
    assert.equal(result.id, fixture.id);
});
test('image options map by original index', async () => {
    const q = {
        ...fixture,
        hasFigure: true,
        options: ['圖示選項 1', 'B', 'C', 'D'],
        sourceImages: [1, 2, 3, 4].map((i) => '/question-images/test-' + i + '.png')
    };
    const result = await convertQuestion(q, image);
    assert.deepEqual(result.choiceImages, q.sourceImages);
    await assert.rejects(convertQuestion({...q, sourceImages: [...q.sourceImages].reverse()}, image));
});
test('prompt figure and rejection of whole page, missing image and invalid answer', async () => {
    const q = {...fixture, hasFigure: true, sourceImage: '/question-images/test.png'};
    assert.deepEqual((await convertQuestion(q, image)).promptImages, [q.sourceImage]);
    await assert.rejects(convertQuestion({...q, sourceImage: '/question-images/test-page-7.png'}, image));
    await assert.rejects(convertQuestion({...q, sourceImage: undefined}, image));
    await assert.rejects(convertQuestion({...q, answers: [0]}, image));
});
test('five pilot items keep exact source IDs, answers and image indices', async () => {
    const source = JSON.parse(
        await readFile(new URL('../public/banks/indoor-wiring-c/pilot-source.json', import.meta.url))
    );
    const {subject} = JSON.parse(
        await readFile(new URL('../public/banks/indoor-wiring-c/pilot.json', import.meta.url))
    );
    const questions = subject.topics.flatMap((t) => t.questions);
    assert.equal(questions.length, 5);
    for (const original of source.questions) {
        const q = questions.find((q) => q.id === original.id);
        assert.equal(q.prompt, original.prompt);
        assert.deepEqual(q.choices, original.options);
        assert.equal(q.answerIndex, original.answers[0] - 1);
        if (q.choiceImages) assert.equal(q.choiceImages.length, 4);
        for (const img of [...(q.promptImages ?? []), ...(q.choiceImages ?? [])]) {
            assert.equal(img.startsWith('data:image/png;base64,iVBORw0KGgo'), true);
        }
    }
    const sections = subject.topics.map((t) => ({id: t.id, titleZh: t.name}));
    assert.equal(makeSubject(questions, {sections}, true).id, subject.id);
});


test('all 1,018 source records can be converted without losing answers or image positions', async () => {
    const source = JSON.parse(
        await readFile(new URL('../public/banks/indoor-wiring-c/source-questions.json', import.meta.url))
    );
    const template = JSON.parse(
        await readFile(new URL('../public/banks/indoor-wiring-c/bank-template.json', import.meta.url))
    );
    const questions = template.subjects.flatMap((subject) => subject.topics.flatMap((topic) => topic.questions));
    const byId = new Map(questions.map((question) => [question.id, question]));
    assert.equal(source.length, 1018);
    assert.equal(byId.size, 1018);
    assert.deepEqual(template.quarantine, []);
    for (const original of source) {
        assert.deepEqual(await convertQuestion(original, image), byId.get(original.id));
    }
});
