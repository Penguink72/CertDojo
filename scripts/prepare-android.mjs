import {spawnSync} from 'node:child_process';
import {cp, mkdir, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const root = resolve(import.meta.dirname, '..');
const mobile = resolve(root, 'mobile');
const windows = process.platform === 'win32';
const npm = windows ? 'npm.cmd' : 'npm';

function run(command, args, cwd, env = process.env) {
    const result = spawnSync(command, args, {cwd, env, stdio: 'inherit', shell: windows});
    if (result.error || result.status !== 0) throw result.error ?? Error(command + ' failed: ' + result.status);
}

run(npm, ['run', 'build'], root, {...process.env, VITE_CERTDOJO_MOBILE: '1', VITE_APP_BASE: '/'});
const dist = resolve(root, 'dist');
const bank = JSON.parse(await readFile(resolve(dist, 'banks/indoor-wiring-c/offline.json'), 'utf8'));
const questions = bank.flatMap((s) => s.topics.flatMap((t) => t.questions));
if (questions.length !== 1018 || new Set(questions.map((q) => q.id)).size !== 1018) {
    throw Error('incomplete mobile bank');
}
const html = await readFile(resolve(dist, 'index.html'), 'utf8');
if (html.includes('/CertDojo/') || html.includes('registerSW.js')) throw Error('wrong web target');
const www = resolve(mobile, 'www');
await rm(www, {recursive: true, force: true});
await cp(dist, www, {recursive: true});
// Source transcription and audits remain in git; the phone needs only the usable banks.
for (const name of [
    'source-questions.json',
    'bank-template.json',
    'assets-manifest.json',
    'learning.json',
    'pilot-source.json'
]) {
    await rm(resolve(www, 'banks/indoor-wiring-c', name), {force: true});
}
await rm(resolve(www, '404.html'), {force: true});
let lock = false;
try {
    lock = (await stat(resolve(mobile, 'package-lock.json'))).isFile();
} catch {
    // First initialization generates the wrapper's own lockfile.
}
run(npm, [lock ? 'ci' : 'install', '--no-audit', '--no-fund'], mobile);
const cap = resolve(mobile, 'node_modules/@capacitor/cli/bin/capacitor');
const android = resolve(mobile, 'android');
let platform = false;
try {
    platform = (await stat(resolve(android, 'app/build.gradle'))).isFile();
} catch {
    // First initialization uses the pinned official Android template.
}
if (!platform) {
    await mkdir(mobile, {recursive: true});
    run(process.execPath, [cap, 'add', 'android'], mobile);
}
run(process.execPath, [cap, 'sync', 'android'], mobile);
const gradle = resolve(android, 'app/build.gradle');
const original = await readFile(gradle, 'utf8');
const updated = original
    .replace(/versionCode\s+\d+/, 'versionCode 1')
    .replace(/versionName\s+["'][^"']*["']/, 'versionName "0.1.0"');
if (!updated.includes('versionCode 1') || !updated.includes('versionName "0.1.0"'))
    throw Error('unexpected Android template');
await writeFile(gradle, updated);
// Use the existing app icon for the generated shell's launcher artwork.
const res = resolve(android, 'app/src/main/res');
const icon = resolve(root, 'public/icon-192.png');
for (const density of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
    for (const filename of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
        const dest = resolve(res, 'mipmap-' + density, filename);
        try {
            await stat(dest);
            await cp(icon, dest);
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
        }
    }
}
console.log('Android shell prepared: mobile/android; 1018 bundled questions; version 0.1.0');
if (process.argv.includes('--assemble')) {
    run(windows ? 'gradlew.bat' : './gradlew', ['assembleDebug', '--no-daemon'], android);
}
