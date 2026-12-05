import {ReasoningSteps} from '../components/ReasoningSteps';
import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {useQuizStore} from '../store/useQuizStore';
import type {LearningFilter, MultipleChoiceQuestion} from '../types';
import {EmbeddedQuestionImage} from '../components/EmbeddedQuestionImage';
import {RichText} from '../components/RichText';
import {QuestionMedia} from '../components/QuestionMedia';
import {
    buildOfficialExam,
    buildCustomExam,
    customPool,
    startExam,
    remainingSeconds,
    submitExam,
    updateExam,
    gradeExam,
    type ExamState
} from '../cert/mockExam/exam.mjs';

function currentTime() {
    return Date.now();
}

function Figures({question}: {question: MultipleChoiceQuestion}) {
    return (
        <>
            <RichText>{question.prompt}</RichText>
            {question.media && <QuestionMedia media={question.media} />}
            {question.promptImages?.map((src, i) => (
                <EmbeddedQuestionImage key={src + i} src={src} alt={`題幹圖 ${i + 1}`} />
            ))}
        </>
    );
}

function Choice({question, index}: {question: MultipleChoiceQuestion; index: number}) {
    const image = question.choiceImages?.[index];
    return (
        <div className="min-w-0">
            <RichText inline>{`${index + 1}. ${question.choices[index]}`}</RichText>
            {image && <EmbeddedQuestionImage key={image} src={image} alt={`選項 ${index + 1}`} />}
        </div>
    );
}

export function ExamPage() {
    const profiles = useQuizStore((s) => s.profiles);
    const activeProfileId = useQuizStore((s) => s.activeProfileId);
    const subjects = profiles[activeProfileId]?.subjects ?? [];
    const [exam, setExam] = useState<ExamState | null>(null);
    const [mode, setMode] = useState<'official' | 'custom'>('official');
    const [scope, setScope] = useState('indoor-wiring-c');
    const [topicIds, setTopicIds] = useState<string[]>([]);
    const [level, setLevel] = useState<LearningFilter>('all');
    const [count, setCount] = useState(20);
    const [minutes, setMinutes] = useState(30);
    const [error, setError] = useState('');
    const [clock, setClock] = useState(() => currentTime());
    const [reviewAll, setReviewAll] = useState(false);
    const active = exam !== null && exam.submittedAt === null;

    useEffect(() => {
        if (!active) return;
        const tick = () => {
            const now = currentTime();
            setClock(now);
            setExam((current) => (current ? updateExam(current, {type: 'tick'}, now) : current));
        };
        const timer = window.setInterval(tick, 250);
        const warn = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', warn);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener('beforeunload', warn);
        };
    }, [active]);

    const poolSubjects = subjects.filter((s) => s.id === scope);
    const topics = poolSubjects.flatMap((s) => s.topics);
    const size = customPool(poolSubjects, topicIds, level).length;
    const begin = () => {
        try {
            const questions =
                mode === 'official'
                    ? buildOfficialExam(subjects)
                    : buildCustomExam(poolSubjects, {count, minutes, topicIds, level});
            const now = currentTime();
            setExam(startExam(questions, mode === 'official' ? 100 : minutes, now));
            setClock(now);
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : '無法建立考試');
        }
    };

    const controls = 'rounded border border-slate-400 p-2 bg-white dark:bg-slate-800';
    if (!exam)
        return (
            <main className="max-w-3xl mx-auto p-4 md:p-8 space-y-4">
                <Link to="/" className="underline">
                    返回練習
                </Link>
                <h1 className="text-2xl font-bold">模擬考試</h1>
                <p>正式規格：80 題、100 分鐘、60 分及格。專業 64 題，四類共同科目各 4 題。</p>
                <p className="text-sm">題庫仍為來源候選版。考試不改動日常熟練度；離開或重新整理頁面會結束本次測驗。</p>
                <label className="block">
                    模式
                    <select
                        className={controls}
                        value={mode}
                        onChange={(e) => setMode(e.target.value === 'custom' ? 'custom' : 'official')}
                    >
                        <option value="official">正式規格</option>
                        <option value="custom">自訂測驗</option>
                    </select>
                </label>
                {mode === 'custom' && (
                    <div className="space-y-3">
                        <label className="block">
                            科目
                            <select
                                className={controls}
                                value={scope}
                                onChange={(e) => {
                                    setScope(e.target.value);
                                    setTopicIds([]);
                                }}
                            >
                                <option value="">請選擇科目</option>
                                {subjects.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <details>
                            <summary>選擇章節（未選即全部）</summary>
                            {topics.map((t) => (
                                <label key={t.id} className="block">
                                    <input
                                        type="checkbox"
                                        checked={topicIds.includes(t.id)}
                                        onChange={(e) =>
                                            setTopicIds((old) =>
                                                e.target.checked ? [...old, t.id] : old.filter((id) => id !== t.id)
                                            )
                                        }
                                    />
                                    {t.name}
                                </label>
                            ))}
                        </details>
                        <label className="block">
                            分級
                            <select
                                className={controls}
                                value={level}
                                onChange={(e) => setLevel(e.target.value as LearningFilter)}
                            >
                                <option value="all">全部</option>
                                <option value="L1">L1</option>
                                <option value="L2">L2</option>
                                <option value="L3">L3</option>
                                <option value="unclassified">未分級</option>
                            </select>
                        </label>
                        <label className="block">
                            題數{' '}
                            <input
                                type="number"
                                className={controls}
                                min={1}
                                max={1018}
                                value={count}
                                onChange={(e) => setCount(Number(e.target.value))}
                            />
                        </label>
                        <label className="block">
                            分鐘{' '}
                            <input
                                type="number"
                                className={controls}
                                min={1}
                                max={180}
                                value={minutes}
                                onChange={(e) => setMinutes(Number(e.target.value))}
                            />
                        </label>
                        <p>可抽取 {size} 題（四選一題型）</p>
                    </div>
                )}
                <button type="button" className="btn-primary" onClick={begin}>
                    開始考試
                </button>
                {error && (
                    <p role="alert" className="text-red-600">
                        {error}
                    </p>
                )}
            </main>
        );

    if (exam.submittedAt !== null) {
        const grade = gradeExam(exam);
        return (
            <main className="max-w-3xl mx-auto p-4 md:p-8 space-y-4">
                <h1 className="text-2xl font-bold">
                    考試結果：{grade.score.toFixed(2)} 分 · {grade.passed ? '及格' : '未及格'}
                </h1>
                <p>
                    答對 {grade.correct}／{grade.total} · 答錯 {grade.wrong} · 未作答 {grade.blank}
                </p>
                {Object.entries(grade.levels).map(([key, v]) => (
                    <p key={key}>
                        {key === 'unclassified' ? '未分級' : key}：對 {v.correct}／錯 {v.wrong}／空白 {v.blank}
                    </p>
                ))}
                <button className={controls} onClick={() => setReviewAll(!reviewAll)}>
                    {reviewAll ? '只看錯題及空白' : '查看全部題目'}
                </button>
                {grade.rows
                    .filter((r) => reviewAll || r.status !== 'correct')
                    .map((r) => (
                        <article key={r.question.id} className="rounded border p-3 space-y-2">
                            <p>
                                {r.question.id} ·{' '}
                                {r.status === 'correct' ? '正確' : r.status === 'wrong' ? '錯誤' : '未答'}
                            </p>
                            <Figures question={r.question} />
                            {r.question.choices.map((_, i) => (
                                <div
                                    key={i}
                                    className={
                                        i === r.question.answerIndex
                                            ? 'text-green-700 dark:text-green-300 font-bold'
                                            : ''
                                    }
                                >
                                    <Choice question={r.question} index={i} />
                                    {i === r.question.answerIndex ? '（正解）' : ''}
                                    {i === r.answer ? '（你的答案）' : ''}
                                </div>
                            ))}
                            {r.question.explanation && <RichText>{r.question.explanation}</RichText>}
                            <ReasoningSteps question={r.question} />
                        </article>
                    ))}
                <button
                    className="btn-primary"
                    onClick={() => {
                        setExam(null);
                        setReviewAll(false);
                    }}
                >
                    重新測驗
                </button>
                <Link to="/" className="underline ml-4">
                    返回練習
                </Link>
            </main>
        );
    }
    const question = exam.questions[exam.index];
    const left = remainingSeconds(exam, clock);
    const act = (action: Parameters<typeof updateExam>[1]) => {
        const now = currentTime();
        setExam((current) => (current ? updateExam(current, action, now) : current));
    };
    return (
        <main className="max-w-3xl mx-auto p-4 md:p-8 space-y-4">
            <header className="sticky top-0 z-10 bg-white dark:bg-slate-900 p-2 border-b">
                <h1 className="font-bold">
                    模擬考試 · {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
                </h1>
                <p>
                    已答 {Object.keys(exam.answers).length}／{exam.questions.length} · 標記 {exam.flags.length}
                </p>
            </header>
            <div className="flex flex-wrap gap-1">
                {exam.questions.map((q, i) => (
                    <button
                        key={q.id}
                        type="button"
                        aria-current={i === exam.index ? 'step' : undefined}
                        className={`w-9 h-9 rounded border ${i === exam.index ? 'ring-2 ring-indigo-500' : ''} ${exam.flags.includes(q.id) ? 'bg-amber-200 text-black' : Object.hasOwn(exam.answers, q.id) ? 'bg-green-200 text-black' : ''}`}
                        onClick={() => act({type: 'goto', index: i})}
                    >
                        {i + 1}
                        {exam.flags.includes(q.id) ? '*' : ''}
                    </button>
                ))}
            </div>
            <section key={question.id} className="rounded border p-4 space-y-3">
                <p className="text-sm">第 {exam.index + 1} 題</p>
                <Figures question={question} />
                {question.choices.map((_, i) => (
                    <button
                        key={i}
                        type="button"
                        aria-pressed={exam.answers[question.id] === i}
                        className={`block w-full text-left rounded border p-3 ${exam.answers[question.id] === i ? 'ring-2 ring-indigo-500' : ''}`}
                        onClick={() => act({type: 'answer', index: i})}
                    >
                        <Choice question={question} index={i} />
                    </button>
                ))}
            </section>
            <div className="flex flex-wrap gap-2">
                <button
                    className={controls}
                    disabled={exam.index === 0}
                    onClick={() => act({type: 'goto', index: exam.index - 1})}
                >
                    上一題
                </button>
                <button
                    className={controls}
                    disabled={exam.index === exam.questions.length - 1}
                    onClick={() => act({type: 'goto', index: exam.index + 1})}
                >
                    下一題
                </button>
                <button className={controls} onClick={() => act({type: 'clear'})}>
                    清除答案
                </button>
                <button className={controls} onClick={() => act({type: 'flag'})}>
                    {exam.flags.includes(question.id) ? '取消標記' : '標記複查'}
                </button>
                <button
                    className="btn-primary"
                    onClick={() => {
                        if (window.confirm('確定交卷？未答題視為錯誤。')) {
                            const now = currentTime();
                            setExam((current) => (current ? submitExam(current, now) : current));
                        }
                    }}
                >
                    交卷
                </button>
            </div>
        </main>
    );
}
