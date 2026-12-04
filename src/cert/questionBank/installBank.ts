import type {Question, Subject} from '../../types';
import {validateSubjects} from '../../utils/importValidation';
import {isEmbeddedImage} from '../../utils/questionImages';

const SOURCE = 'https://raw.githubusercontent.com/JaredSong/levelup-tw/14cfc25ba23777b11d1ab8a9ea9ff55e85f58393/public';
const BASE = `${import.meta.env.BASE_URL}banks/indoor-wiring-c/`;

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

export type BankProgress = (done: number, total: number) => void;

type Template = {format: string; subjects: Subject[]; commit: string};
type LearningEntry = {level: 'L1' | 'L2' | 'L3'; answerIndex: number; explanation?: string};
type LearningData = {revision: string; questions: Record<string, LearningEntry>};

function imagePaths(q: Question): string[] {
    const choices = q.type === 'multiple_choice' || q.type === 'multiple_answer' ? q.choiceImages ?? [] : [];
    return [...(q.promptImages ?? []), ...choices.filter((v): v is string => v !== null)];
}

function embeddedPng(path: string): Promise<string> {
    if (!REVIEWED_IMAGE_PATHS.has(path) && (!/^\/question-images\/[A-Za-z0-9_-]+\.png$/.test(path) || /-page-\d+\.png$/.test(path))) {
        return Promise.reject(new Error('無效或整頁圖片：' + path));
    }
    return fetch(SOURCE + path, {signal: AbortSignal.timeout(30000)}).then(async (response) => {
        if (!response.ok) throw new Error(`圖片下載失敗：${path} (${response.status})`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (
            bytes.length > 6 * 1024 * 1024 - 32 ||
            bytes.slice(0, 8).join(',') !== '137,80,78,71,13,10,26,10'
        ) {
            throw new Error('PNG 格式錯誤：' + path);
        }
        const result = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('圖片讀取失敗：' + path));
            reader.onload = () => resolve(String(reader.result));
            reader.readAsDataURL(new Blob([bytes], {type: 'image/png'}));
        });
        if (!isEmbeddedImage(result)) throw new Error('圖片編碼錯誤：' + path);
        return result;
    });
}

/** Resolve every required figure before importing any of this bank. No incomplete image questions. */
export async function prepareIndoorWiringBank(onProgress: BankProgress): Promise<Subject[]> {
    const response = await fetch(BASE + 'bank-template.json');
    if (!response.ok) throw new Error('題庫資料下載失敗');
    const template = (await response.json()) as Template;
    if (template.format !== 'certdojo-bank-template-v1' || template.commit !== '14cfc25ba23777b11d1ab8a9ea9ff55e85f58393') {
        throw new Error('不支援的題庫版次');
    }
    const questions = template.subjects.flatMap((subject) => subject.topics.flatMap((topic) => topic.questions));
    if (questions.length !== 1018 || new Set(questions.map((question) => question.id)).size !== 1018) {
        throw new Error('題庫數量或題號不一致');
    }
    const learningResponse = await fetch(BASE + 'learning.json');
    if (!learningResponse.ok) throw new Error('學習材料下載失敗');
    const learning = (await learningResponse.json()) as LearningData;
    if (learning.revision !== '007003A13') throw new Error('學習材料版次錯誤');
    for (const question of questions) {
        const entry = learning.questions[question.id];
        if (entry && question.type === 'multiple_choice' && question.answerIndex === entry.answerIndex) {
            question.learningLevel = entry.level;
            if (entry.explanation) question.explanation = entry.explanation;
        }
    }
    const paths = [...new Set(questions.flatMap(imagePaths))];
    const media = new Map<string, string>();
    let next = 0;
    onProgress(0, paths.length);
    await Promise.all(
        Array.from({length: 6}, async () => {
            while (next < paths.length) {
                const path = paths[next++];
                media.set(path, await embeddedPng(path));
                onProgress(media.size, paths.length);
            }
        })
    );
    const resolve = (path: string) => {
        const image = media.get(path);
        if (!image) throw new Error('遺失圖片：' + path);
        return image;
    };
    for (const question of questions) {
        if (question.promptImages) question.promptImages = question.promptImages.map(resolve);
        if ((question.type === 'multiple_choice' || question.type === 'multiple_answer') && question.choiceImages) {
            question.choiceImages = question.choiceImages.map((image) => (image === null ? null : resolve(image)));
        }
    }
    return validateSubjects(template.subjects);
}
