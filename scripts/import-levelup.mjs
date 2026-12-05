import {createHash} from 'node:crypto';
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const SOURCE = {
    repo: 'JaredSong/levelup-tw',
    commit: '14cfc25ba23777b11d1ab8a9ea9ff55e85f58393',
    questionsBlob: 'c8876a2db7cbe7bf2523823c9c60cae0f8b37d48',
    manifestBlob: 'b9c850d6bf5eec33a79bc601e6897303fbe7ab56'
};

const REVIEWED_IMAGE_PATHS = new Set([
    '/question-images/90008-page-2%2013-1.png',
    '/question-images/90008-page-2%2013-2.png',
    '/question-images/90008-page-2%2013-3.png',
    '/question-images/90008-page-2%2013-4.png',
    '/question-images/90009-page-2%202-1.png',
    '/question-images/90009-page-2%202-2.png',
    '/question-images/90009-page-2%202-3.png',
    '/question-images/90009-page-2%202-4.png',
    '/question-images/90009-page-7.png'
]);

export async function convertQuestion(q, loadImage) {
    if (
        q.kind !== 'single' ||
        !Array.isArray(q.options) ||
        q.options.length !== 4 ||
        q.options.some((v) => typeof v !== 'string' || !v.trim()) ||
        !Array.isArray(q.answers) ||
        q.answers.length !== 1 ||
        !Number.isInteger(q.answers[0]) ||
        q.answers[0] < 1 ||
        q.answers[0] > 4 ||
        typeof q.prompt !== 'string' ||
        !q.prompt.trim() ||
        !q.id ||
        !q.section
    ) {
        throw new Error('invalid single-choice source');
    }
    const images = q.sourceImages?.length ? q.sourceImages : q.sourceImage ? [q.sourceImage] : [];
    const placeholders = q.options.some((v) => /^圖示選項\s*\d+$/.test(v));
    if (
        images.some(
            (v) =>
                !REVIEWED_IMAGE_PATHS.has(v) &&
                (!/^\/question-images\/[A-Za-z0-9_-]+\.png$/.test(v) || /-page-\d+\.png$/.test(v))
        )
    ) {
        throw new Error('unsafe or whole-page image; needs original crop review');
    }
    if (q.hasFigure && !images.length) throw new Error('missing figure');
    const result = {
        id: q.id,
        type: 'multiple_choice',
        topicId: q.section,
        prompt: q.prompt,
        choices: [...q.options],
        answerIndex: q.answers[0] - 1
    };
    if (placeholders) {
        if (images.length !== 4 || images.some((v, i) => !v.endsWith(`-${i + 1}.png`))) {
            throw new Error('ambiguous option-image mapping');
        }
        result.choiceImages = await Promise.all(images.map(loadImage));
    } else if (images.length === 1) {
        result.promptImages = [await loadImage(images[0])];
    } else if (images.length) {
        throw new Error('ambiguous prompt-image mapping');
    }
    return result;
}

export function makeSubject(questions, manifest, pilot) {
    return {
        id: pilot ? 'indoor-wiring-c-pilot' : 'indoor-wiring-c',
        name: pilot ? '丙級室內配線（A13 試用題）' : '丙級室內配線（A13）',
        topics: manifest.sections
            .map((section) => ({
                id: section.id,
                name: section.titleZh,
                questions: questions.filter((q) => q.topicId === section.id)
            }))
            .filter((t) => t.questions.length)
    };
}

async function download(path, expectedBlob) {
    const url = `https://raw.githubusercontent.com/${SOURCE.repo}/${SOURCE.commit}/public/${path}`;
    const response = await fetch(url, {signal: AbortSignal.timeout(30000)});
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${path}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (expectedBlob) {
        const hash = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
        if (hash !== expectedBlob) throw new Error(`Git blob mismatch: ${path}`);
    }
    return bytes;
}

async function main() {
    const prefix = 'data/exams/indoor-wiring-c/';
    const manifest = JSON.parse(await download(prefix + 'manifest.json', SOURCE.manifestBlob));
    const raw = JSON.parse(await download(prefix + 'questions.json', SOURCE.questionsBlob));
    if (
        manifest.version !== 'A13' ||
        raw.length !== 1018 ||
        manifest.questionCount !== raw.length ||
        new Set(raw.map((q) => q.id)).size !== raw.length
    ) {
        throw new Error('unexpected source revision/count/IDs');
    }
    const sections = new Map(manifest.sections.map((s) => [s.id, s]));
    if (
        raw.some((q) => !sections.has(q.section)) ||
        manifest.sections.some((s) => raw.filter((q) => q.section === s.id).length !== s.questionCount)
    ) {
        throw new Error('section count mismatch');
    }
    const cache = new Map();
    const loadImage = async (path) => {
        if (!cache.has(path)) {
            const bytes = await download(path.slice(1));
            if (bytes.length > 6 * 1024 * 1024 - 32 || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
                throw new Error('invalid PNG: ' + path);
            }
            cache.set(path, 'data:image/png;base64,' + bytes.toString('base64'));
        }
        return cache.get(path);
    };
    const converted = [];
    const quarantined = [];
    for (const q of raw) {
        try {
            converted.push(await convertQuestion(q, loadImage));
        } catch (error) {
            quarantined.push({id: q.id, reason: String(error)});
        }
    }
    const out = resolve(process.argv[2] ?? 'generated/indoor-wiring-c');
    await mkdir(out, {recursive: true});
    await writeFile(
        resolve(out, 'audit.json'),
        JSON.stringify({source: SOURCE, manifest, total: raw.length, converted: converted.length, quarantined}, null, 4)
    );
    await writeFile(
        resolve(out, 'candidate.json'),
        JSON.stringify({requizleSubjectExport: 1, subject: makeSubject(converted, manifest, false)})
    );
    await writeFile(resolve(out, 'source-questions.json'), JSON.stringify(raw));
    console.log(`Converted ${converted.length}/${raw.length}; quarantine: ${quarantined.length}`);
    if (quarantined.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
