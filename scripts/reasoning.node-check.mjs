import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {solve} from '../src/cert/reasoning/engine.mjs';
import {officialCases, contractForQuestion} from '../src/cert/reasoning/officialCases.mjs';

const source = JSON.parse(
    await readFile(new URL('../public/banks/indoor-wiring-c/source-questions.json', import.meta.url))
);
const near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(b)));
for (const c of officialCases)
    test(c.id, () => {
        const q = source.find((q) => q.id === c.id);
        const input = {
            id: q.id,
            type: 'multiple_choice',
            prompt: q.prompt,
            choices: q.options,
            answerIndex: q.answers[0] - 1
        };
        const contract = contractForQuestion(input);
        assert.ok(contract);
        assert.equal(contractForQuestion({...input, prompt: input.prompt + ' changed'}), null);
        const result = solve(contract);
        assert.equal(result.status, 'solved');
        for (const path of result.paths) near(path.value, c.expected);
    });
const original = [
    ['ohm', 'dc', {V: 100, R: 20}, 'I', 5],
    ['reverse', 'dc', {V: 100, I: 5}, 'R', 20],
    ['power', 'dc', {V: 100, R: 20}, 'P', 500],
    ['parallel', 'parallel', {V: 100, R1: 20, R2: 50}, 'I', 7],
    ['series', 'series', {V: 100, R1: 20, R2: 30}, 'I', 2],
    ['energy', 'dc', {P: 500, t: 7200}, 'EkWh', 1],
    ['transformer', 'ideal-transformer', {V1: 220, N1: 200, N2: 100}, 'V2', 110]
];
for (const [id, model, known, target, expected] of original)
    test('C01 ' + id, () => {
        const r = solve({model, known, target});
        assert.equal(r.status, 'solved');
        for (const p of r.paths) near(p.value, expected);
    });
test('power distinct proofs', () => {
    const r = solve({model: 'dc', known: {V: 100, R: 20}, target: 'P'});
    assert.ok(r.paths.some((p) => p.steps.length === 1));
    assert.ok(r.paths.some((p) => p.steps.length === 2));
});
test('parallel distinct proofs', () => {
    const r = solve({model: 'parallel', known: {V: 100, R1: 20, R2: 50}, target: 'I'});
    assert.ok(r.paths.some((p) => p.steps.some((s) => s.rule === 'parallel.I')));
    assert.ok(r.paths.some((p) => p.steps.some((s) => s.rule === 'parallel.R')));
});
test('reject contradictory givens', () =>
    assert.throws(() => solve({model: 'dc', known: {V: 100, R: 20, I: 3}, target: 'P'}), /inconsistent/));
test('reject zero resistance', () =>
    assert.throws(() => solve({model: 'dc', known: {V: 100, R: 0}, target: 'I'}), /invalid/));
test('insufficient inputs', () =>
    assert.equal(solve({model: 'dc', known: {V: 100}, target: 'I'}).status, 'underdetermined'));
test('zero divided by zero not inferred', () =>
    assert.equal(solve({model: 'dc', known: {V: 0, I: 0}, target: 'R'}).status, 'underdetermined'));
test('model boundary', () =>
    assert.throws(() => solve({model: 'dc', known: {R1: 20, R2: 30}, target: 'R'}), /invalid/));
test('transformer inverse current', () =>
    near(solve({model: 'ideal-transformer', known: {I1: 2, N1: 100, N2: 50}, target: 'I2'}).paths[0].value, 4));
test('reject non-motoring slip', () =>
    assert.throws(() => solve({model: 'motor', known: {f: 60, poles: 4, Nr: 1900}, target: 'slip'}), /invalid/));
