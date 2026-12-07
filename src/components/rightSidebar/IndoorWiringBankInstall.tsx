import {useState} from 'react';
import {useQuizStore} from '../../store/useQuizStore';
import {prepareIndoorWiringBank} from '../../cert/questionBank/installBank';
import {isMobileBuild} from '../../cert/mobile/platform';

export function IndoorWiringBankInstall() {
    const importSubjects = useQuizStore((state) => state.importSubjects);
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState('');

    async function install() {
        setBusy(true);
        setStatus('讀取題庫…');
        try {
            const subjects = await prepareIndoorWiringBank((done, total) =>
                setStatus(`讀取完整題庫：${done}/${total}`)
            );
            importSubjects(subjects);
            setStatus('已匯入專業 618 題及共同科目 400 題。');
        } catch (error) {
            setStatus(error instanceof Error ? error.message : '匯入失敗，請重試');
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="space-y-2 rounded-lg border border-slate-300 dark:border-slate-600 p-3">
            <p className="font-semibold">丙級室內配線題庫</p>
            <p className="text-xs">
                A13 專業 618 題、116 年共同科目候選 400 題。
                {isMobileBuild ? '題庫已內建於 APK。' : '完整題庫已由發布端打包；完成 PWA 快取後可離線使用。'}
            </p>
            <button type="button" disabled={busy} onClick={() => void install()} className="btn-primary w-full">
                {busy ? '匯入中…' : '安裝 1,018 題（含原圖）'}
            </button>
            <a
                href={`${import.meta.env.BASE_URL}banks/indoor-wiring-c/offline.json`}
                download="certdojo-indoor-wiring-complete.json"
                className="block text-xs underline"
            >
                下載完整含圖題庫（可獨立備份及匯入）
            </a>
            <a
                href={`${import.meta.env.BASE_URL}banks/indoor-wiring-c/text-only.json`}
                download="certdojo-text-only.json"
                className="block text-xs underline"
            >
                下載純文字題庫（不含圖題，可離線匯入）
            </a>
            {status && (
                <p role="status" className="text-xs break-words">
                    {status}
                </p>
            )}
        </div>
    );
}
