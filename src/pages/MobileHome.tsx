import {Link} from 'react-router-dom';
import {BookOpen, ClipboardList, Network} from 'lucide-react';
import {useQuizStore} from '../store/useQuizStore';

export function MobileHome() {
    const profileId = useQuizStore((s) => s.activeProfileId);
    const profile = useQuizStore((s) => s.profiles[profileId]);
    const startSession = useQuizStore((s) => s.startSession);
    const subjects = profile?.subjects ?? [];
    const start = (id: string) => {
        if (profile?.session.subjectId !== id) startSession(id);
    };
    return (
        <main className="mx-auto max-w-xl space-y-4 p-4">
            <header>
                <h1 className="text-2xl font-bold">CertDojo 證照道場</h1>
                <p className="text-sm">室內配線－屋內線路裝修丙級</p>
            </header>
            <section className="rounded-xl border p-4">
                <h2 className="font-bold">內建題庫</h2>
                <p className="text-sm">A13 專業與 116 年共同科目候選版。無需網路。</p>
                {subjects
                    .filter((s) => s.id === 'indoor-wiring-c' || s.id === 'indoor-wiring-common-116')
                    .map((s) => (
                        <Link
                            key={s.id}
                            to="/study"
                            onClick={() => start(s.id)}
                            className="mt-3 flex min-h-12 items-center justify-between rounded-lg border p-3"
                        >
                            <span>{s.id === 'indoor-wiring-c' ? '專業科目' : '共同科目'}</span>
                            <span>{s.topics.reduce((n, t) => n + t.questions.length, 0)} 題</span>
                        </Link>
                    ))}
            </section>
            <Link to="/study" className="flex min-h-14 items-center gap-3 rounded-xl border p-4">
                <BookOpen />
                <span>繼續刷題／章節與分級</span>
            </Link>
            <Link to="/exam" className="flex min-h-14 items-center gap-3 rounded-xl border p-4">
                <ClipboardList />
                <span>模擬考試（80 題／100 分鐘）</span>
            </Link>
            <Link to="/knowledge" className="flex min-h-14 items-center gap-3 rounded-xl border p-4">
                <Network />
                <span>電學推演與自訂知識</span>
            </Link>
            <p className="text-xs">學習資料保留在手機；題庫仍待獨立官方 PDF 全題校對。</p>
        </main>
    );
}
