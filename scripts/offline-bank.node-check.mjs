import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateAssetManifest, buildOfflineBank} from './offline-bank-core.mjs';
const read = async (name) =>
    JSON.parse(await readFile(new URL('../public/banks/indoor-wiring-c/' + name, import.meta.url)));
const [bank, learning, manifest] = await Promise.all([
    read('bank-template.json'),
    read('learning.json'),
    read('assets-manifest.json')
]);
const paths = validateAssetManifest(bank, manifest);
const embedded = Object.fromEntries(paths.map((p) => [p, 'data:image/png;base64,iVBORw0KGgo=']));
test('all 141 source paths have pinned hash and length', () => {
    assert.equal(paths.length, 141);
    assert.equal(new Set(Object.values(manifest.assets).map((a) => a.sha)).size, 121);
});
test('complete bank keeps all 1018 original answers, 69 figures and 550 annotations', () => {
    const original = bank.subjects.flatMap((s) => s.topics.flatMap((t) => t.questions));
    const output = buildOfflineBank(bank, learning, manifest, embedded).flatMap((s) =>
        s.topics.flatMap((t) => t.questions)
    );
    assert.equal(output.length, 1018);
    assert.equal(output.filter((q) => q.promptImages || q.choiceImages).length, 69);
    assert.equal(output.filter((q) => q.learningLevel).length, 550);
    assert.equal(output.filter((q) => q.explanation).length, 19);
    for (let i = 0; i < original.length; i++) {
        assert.equal(output[i].id, original[i].id);
        assert.equal(output[i].prompt, original[i].prompt);
        assert.deepEqual(output[i].choices, original[i].choices);
        assert.equal(output[i].answerIndex, original[i].answerIndex);
    }
});
test('reject missing image and altered manifest', () => {
    assert.throws(() => buildOfflineBank(bank, learning, manifest, {}));
    assert.throws(() => validateAssetManifest(bank, {...manifest, commit: 'wrong'}));
});
