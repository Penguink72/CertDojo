import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {
    buildOfficialExam,
    buildCustomExam,
    startExam,
    updateExam,
    submitExam,
    gradeExam,
    remainingSeconds,
    customPool,
    COMMON_TOPICS
} from '../src/cert/mockExam/exam.mjs';

const bank = JSON.parse(await readFile(new URL('../public/banks/indoor-wiring-c/bank-template.json', import.meta.url)));
const subjects = bank.subjects;
const rng = () => 0.42;
test('official quota and unique IDs', () => {
    const q = buildOfficialExam(subjects, rng);
    assert.equal(q.length, 80);
    assert.equal(new Set(q.map((x) => x.id)).size, 80);
    assert.equal(q.filter((x) => x.id.startsWith('00700-')).length, 64);
    for (const topic of COMMON_TOPICS) assert.equal(q.filter((x) => x.topicId === topic).length, 4);
});
test('incomplete bank rejected', () => assert.throws(() => buildOfficialExam([subjects[0]], rng)));
test('custom chapter and level filter', () => {
    const q = structuredClone(subjects[0]);
    q.topics[0].questions[0].learningLevel = 'L2';
    const pool = customPool([q], [q.topics[0].id], 'L2');
    assert.equal(pool.length, 1);
    assert.equal(
        buildCustomExam([q], {count: 1, minutes: 2, topicIds: [q.topics[0].id], level: 'L2'}, rng)[0].id,
        pool[0].id
    );
    assert.throws(() => buildCustomExam([q], {count: 2, minutes: 2, topicIds: [q.topics[0].id], level: 'L2'}, rng));
});
test('navigation, answer change, clear and flag', () => {
    let e = startExam(buildOfficialExam(subjects, rng), 100, 0);
    const id = e.questions[0].id;
    e = updateExam(e, {type: 'answer', index: 0}, 1);
    e = updateExam(e, {type: 'flag'}, 2);
    e = updateExam(e, {type: 'goto', index: 1}, 3);
    e = updateExam(e, {type: 'goto', index: 0}, 4);
    e = updateExam(e, {type: 'answer', index: 3}, 5);
    assert.equal(e.answers[id], 3);
    assert.deepEqual(e.flags, [id]);
    e = updateExam(e, {type: 'clear'}, 6);
    assert.equal(Object.hasOwn(e.answers, id), false);
});
test('deadline wins over late answer and grading is locked', () => {
    let e = startExam(buildOfficialExam(subjects, rng), 1, 0);
    assert.equal(remainingSeconds(e, 59001), 1);
    assert.throws(() => gradeExam(e));
    e = updateExam(e, {type: 'answer', index: 0}, 60000);
    assert.equal(e.submittedAt, 60000);
    assert.equal(gradeExam(e).blank, 80);
    assert.equal(updateExam(e, {type: 'answer', index: 0}, 60001), e);
});
test('48/80 passes, 47/80 fails, score and blanks exact', () => {
    for (const n of [47, 48]) {
        let e = startExam(buildOfficialExam(subjects, rng), 100, 0);
        for (let i = 0; i < n; i++) {
            e = updateExam(e, {type: 'goto', index: i}, i);
            e = updateExam(e, {type: 'answer', index: e.questions[i].answerIndex}, i);
        }
        const grade = gradeExam(submitExam(e, 100));
        assert.equal(grade.correct, n);
        assert.equal(grade.blank, 80 - n);
        assert.equal(grade.passed, n === 48);
        assert.equal(grade.score, n * 1.25);
    }
});
