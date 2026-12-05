export const PIN = '14cfc25ba23777b11d1ab8a9ea9ff55e85f58393';

export function imagePaths(bank) {
    return [
        ...new Set(
            bank.subjects.flatMap((s) =>
                s.topics.flatMap((t) =>
                    t.questions.flatMap((q) =>
                        [...(q.promptImages ?? []), ...(q.choiceImages ?? [])].filter((p) => p !== null)
                    )
                )
            )
        )
    ].sort();
}
export function validateAssetManifest(bank, manifest) {
    const paths = imagePaths(bank);
    if (
        bank.commit !== PIN ||
        manifest.commit !== PIN ||
        paths.length !== 141 ||
        Object.keys(manifest.assets).length !== 141
    )
        throw Error('asset revision or count mismatch');
    for (const path of paths) {
        const asset = manifest.assets[path];
        if (
            !/^\/question-images\/[A-Za-z0-9_%.-]+\.png$/.test(path) ||
            path.includes('..') ||
            !asset ||
            !/^[a-f0-9]{40}$/.test(asset.sha) ||
            !Number.isInteger(asset.size) ||
            asset.size < 8 ||
            asset.size > 6 * 1024 * 1024 - 32
        )
            throw Error('invalid asset ' + path);
    }
    return paths;
}

export function buildOfflineBank(bank, learning, manifest, embedded) {
    const paths = validateAssetManifest(bank, manifest);
    if (learning.revision !== '007003A13') throw Error('learning revision mismatch');
    for (const path of paths)
        if (
            typeof embedded[path] !== 'string' ||
            !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(embedded[path])
        )
            throw Error('missing image ' + path);
    const subjects = JSON.parse(JSON.stringify(bank.subjects));
    const questions = subjects.flatMap((s) => s.topics.flatMap((t) => t.questions));
    if (questions.length !== 1018 || new Set(questions.map((q) => q.id)).size !== 1018 || bank.quarantine.length)
        throw Error('incomplete bank');
    for (const q of questions) {
        const entry = learning.questions[q.id];
        if (entry && entry.answerIndex === q.answerIndex) {
            q.learningLevel = entry.level;
            if (entry.explanation) q.explanation = entry.explanation;
        }
        if (q.promptImages) q.promptImages = q.promptImages.map((p) => embedded[p]);
        if (q.choiceImages) q.choiceImages = q.choiceImages.map((p) => (p === null ? null : embedded[p]));
    }
    return subjects;
}
