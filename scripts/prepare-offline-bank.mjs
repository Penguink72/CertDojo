import {readFile, mkdir, writeFile, rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {PIN, validateAssetManifest, buildOfflineBank} from './offline-bank-core.mjs';

const base = resolve('public/banks/indoor-wiring-c');
const cache = resolve('generated/asset-cache');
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
                try {
                    bytes = await readFile(file);
                } catch {
                    /* no cache */
                }
                if (!bytes || !verified(bytes, asset)) {
                    const url = `https://raw.githubusercontent.com/JaredSong/levelup-tw/${PIN}/public${path}`;
                    const response = await fetch(url, {signal: AbortSignal.timeout(30000)});
                    if (!response.ok) throw Error('HTTP ' + response.status + ' ' + path);
                    bytes = Buffer.from(await response.arrayBuffer());
                    if (!verified(bytes, asset)) throw Error('image hash/size mismatch ' + path);
                    await writeFile(file, bytes);
                }
                return 'data:image/png;base64,' + bytes.toString('base64');
            })()
        );
    return jobs.get(asset.sha);
}
let cursor = 0,
    done = 0;
await Promise.all(
    Array.from({length: 6}, async () => {
        while (cursor < paths.length) {
            const path = paths[cursor++];
            embedded[path] = await load(path);
            done++;
            if (done % 20 === 0 || done === paths.length)
                console.log('Verified PNG paths ' + done + '/' + paths.length);
        }
    })
);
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
