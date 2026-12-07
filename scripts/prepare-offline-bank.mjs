import {readFile, mkdir, writeFile, rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {PIN, validateAssetManifest, buildOfflineBank} from './offline-bank-core.mjs';

const base = resolve('public/banks/indoor-wiring-c');
const cache = resolve('generated/asset-cache');
const vendor = resolve('assets/indoor-wiring-c');
await mkdir(cache, {recursive: true});
const read = async (name) => JSON.parse(await readFile(resolve(base, name), 'utf8'));
const [bank, learning, manifest] = await Promise.all([
    read('bank-template.json'),
    read('learning.json'),
    read('assets-manifest.json')
]);
const paths = validateAssetManifest(bank, manifest);
const gitHash = (bytes) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
function verified(bytes, asset) {
    return (
        bytes.length === asset.size &&
        bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' &&
        gitHash(bytes) === asset.sha
    );
}
// Restore the exact PNGs already included in the committed pilot, if present.
const pilot = await read('pilot.json');
const pilotSubjects = Array.isArray(pilot) ? pilot : pilot.subject ? [pilot.subject] : (pilot.subjects ?? []);
const pilotImages = new Map();
for (const q of pilotSubjects.flatMap((subject) => subject.topics.flatMap((topic) => topic.questions))) {
    for (const image of [...(q.promptImages ?? []), ...(q.choiceImages ?? [])]) {
        if (typeof image !== 'string' || !image.startsWith('data:image/png;base64,')) continue;
        const bytes = Buffer.from(image.split(',')[1], 'base64');
        pilotImages.set(gitHash(bytes), bytes);
    }
}

async function recover(path, asset) {
    const errors = [];
    for (const url of [
        `https://raw.githubusercontent.com/JaredSong/levelup-tw/${PIN}/public${path}`,
        `https://levelup.tw${path}`
    ]) {
        try {
            const response = await fetch(url, {signal: AbortSignal.timeout(30000)});
            if (!response.ok) throw Error('HTTP ' + response.status);
            const bytes = Buffer.from(await response.arrayBuffer());
            if (!verified(bytes, asset)) throw Error('image hash/size mismatch');
            return bytes;
        } catch (error) {
            errors.push(url + ': ' + error.message);
        }
    }
    throw Error('Cannot recover verified original ' + path + '\n' + errors.join('\n'));
}

const embedded = {},
    jobs = new Map();
async function load(path) {
    const asset = manifest.assets[path];
    if (!jobs.has(asset.sha))
        jobs.set(
            asset.sha,
            (async () => {
                const file = resolve(cache, asset.sha + '.png');
                let bytes;
                for (const candidate of [resolve(vendor, asset.sha + '.png'), file]) {
                    try {
                        const data = await readFile(candidate);
                        if (verified(data, asset)) {
                            bytes = data;
                            break;
                        }
                    } catch {
                        // Missing local copy; try the next source.
                    }
                }
                if (!bytes && pilotImages.has(asset.sha) && verified(pilotImages.get(asset.sha), asset)) {
                    bytes = pilotImages.get(asset.sha);
                }
                if (!bytes) bytes = await recover(path, asset);
                await writeFile(file, bytes);
                return 'data:image/png;base64,' + bytes.toString('base64');
            })()
        );
    return jobs.get(asset.sha);
}
let cursor = 0,
    done = 0;
await Promise.all(
    Array.from({length: 3}, async () => {
        while (cursor < paths.length) {
            const path = paths[cursor++];
            embedded[path] = await load(path);
            done++;
            if (done % 20 === 0 || done === paths.length)
                console.log('Verified PNG paths ' + done + '/' + paths.length);
        }
    })
);
// Publish local originals only after every required path has been verified.
if (process.argv.includes('--vendor')) {
    await mkdir(vendor, {recursive: true});
    for (const sha of jobs.keys())
        await writeFile(resolve(vendor, sha + '.png'), await readFile(resolve(cache, sha + '.png')));
    console.log('Vendored ' + jobs.size + ' verified original PNG blobs');
}
const subjects = buildOfflineBank(bank, learning, manifest, embedded);
const output = JSON.stringify(subjects);
const dest = resolve(base, 'offline.json');
if (Buffer.byteLength(output) > 8 * 1024 * 1024) throw Error('offline bank exceeds cache limit');
await writeFile(dest + '.tmp', output);
await rename(dest + '.tmp', dest);
console.log(
    'Offline bank: 1018 questions, ' +
        paths.length +
        ' paths, ' +
        jobs.size +
        ' unique blobs, ' +
        Buffer.byteLength(output) +
        ' bytes'
);
