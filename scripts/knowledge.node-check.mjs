import test from 'node:test';
import assert from 'node:assert/strict';
import {
    compileExpression,
    validateKnowledge,
    validateLibrary,
    solveKnowledge,
    examples
} from '../src/cert/reasoning/knowledge.mjs';
const ohm = examples[0];
test('arithmetic precedence', () => {
    assert.equal(compileExpression('-2^2+3*(4+1)', []).evaluate({}), 11);
    assert.equal(compileExpression('2^3^2', []).evaluate({}), 512);
});
test('reject executable syntax and unlisted variables', () => {
    for (const s of ['alert(1)', 'V.constructor', 'V;1', 'V+unknown', '1//2'])
        assert.throws(() => compileExpression(s, ['V']));
});
test('three explicit directions', () => {
    for (const [known, target, expected] of [
        [{V: 100, R: 20}, 'I', 5],
        [{I: 5, R: 20}, 'V', 100],
        [{I: 5, V: 100}, 'R', 20]
    ])
        assert.equal(solveKnowledge(ohm, known, target, true).value, expected);
});
test('require confirmation and reject invalid domain', () => {
    assert.throws(() => solveKnowledge(ohm, {V: 100, R: 20}, 'I', false));
    assert.throws(() => solveKnowledge(ohm, {V: 100, R: 0}, 'I', true));
});
test('insufficient data', () => assert.equal(solveKnowledge(ohm, {V: 100}, 'I', true).status, 'underdetermined'));
test('nonfinite arithmetic', () => {
    assert.throws(() => compileExpression('V/R', ['V', 'R']).evaluate({V: 1, R: 0}));
    assert.throws(() => compileExpression('10^999', []).evaluate({}));
});
test('reject contradictory formulas and self-dependency', () => {
    assert.throws(() =>
        solveKnowledge(
            {...ohm, directions: [...ohm.directions, {output: 'I', expression: 'V/R+1'}]},
            {V: 100, R: 20},
            'I',
            true
        )
    );
    assert.throws(() => validateKnowledge({...ohm, directions: [{output: 'I', expression: 'I+1'}]}));
});
test('concept, round trip, duplicate and unsafe id', () => {
    assert.deepEqual(validateLibrary(JSON.parse(JSON.stringify(examples))), validateLibrary(examples));
    assert.throws(() => validateLibrary([ohm, ohm]));
    assert.throws(() => validateKnowledge({...ohm, id: 'constructor'}));
});

test('zero current does not invalidate a valid forward proof', () => {
    assert.equal(solveKnowledge(ohm, {V: 0, R: 20}, 'I', true).value, 0);
    assert.equal(solveKnowledge(ohm, {V: 0, I: 0}, 'R', true).status, 'underdetermined');
});
