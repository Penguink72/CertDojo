import {useState} from 'react';
import {KnowledgeFields} from '../components/KnowledgeFields';
import {Link} from 'react-router-dom';
import {useQuizStore} from '../store/useQuizStore';
import {
    examples,
    validateKnowledge,
    validateLibrary,
    solveKnowledge,
    type Knowledge
} from '../cert/reasoning/knowledge.mjs';
import {officialCases} from '../cert/reasoning/officialCases.mjs';
import {solve, units} from '../cert/reasoning/engine.mjs';

const control = 'block w-full rounded border border-slate-400 bg-white dark:bg-slate-800 p-2';
const fmt = (v: number) => Number(v.toPrecision(9)).toString();

function BuiltinLab() {
    const [id, setId] = useState(officialCases[0].id);
    const item = officialCases.find((c) => c.id === id) ?? officialCases[0];
    const [values, setValues] = useState<Record<string, string>>(() =>
        Object.fromEntries(Object.entries(item.known).map(([k, v]) => [k, String(v)]))
    );
    let outcome: ReturnType<typeof solve> | undefined;
    let errorText = '';
    try {
        const known = Object.fromEntries(
            Object.entries(values).map(([k, v]) => [k, v.trim() === '' ? NaN : Number(v)])
        );
        outcome = solve({model: item.model, known, target: item.target});
    } catch (error) {
        errorText = error instanceof Error ? error.message : '無法求解';
    }
    const content = errorText ? (
        <p role="alert">{errorText}</p>
    ) : outcome?.status === 'solved' ? (
        outcome.paths.map((path, i) => (
            <div key={i} className="border rounded p-2">
                <p>
                    路徑 {i + 1}：{fmt(path.value)} {outcome?.unit}
                </p>
                {path.steps.map((step, j) => (
                    <p key={j}>
                        {step.expression} → {fmt(step.value)} {step.unit}
                    </p>
                ))}
            </div>
        ))
    ) : (
        <p>條件不足或搜尋達上限。</p>
    );
    return (
        <section className="space-y-3 border rounded p-4">
            <h2 className="font-bold">原題即時推演（不修改正式題目）</h2>
            <select
                className={control}
                value={id}
                onChange={(e) => {
                    const next = officialCases.find((c) => c.id === e.target.value);
                    if (next) {
                        setId(next.id);
                        setValues(Object.fromEntries(Object.entries(next.known).map(([k, v]) => [k, String(v)])));
                    }
                }}
            >
                {officialCases.map((c) => (
                    <option key={c.id} value={c.id}>
                        {c.id} · {c.model}
                    </option>
                ))}
            </select>
            <p>{item.prompt}</p>
            {item.note && <p className="text-sm">{item.note}</p>}
            {Object.entries(values).map(([k, v]) => (
                <label key={k}>
                    {k}（{units[k]}）
                    <input
                        className={control}
                        type="number"
                        step="any"
                        value={v}
                        onChange={(e) => setValues((old) => ({...old, [k]: e.target.value}))}
                    />
                </label>
            ))}
            <button
                className="underline"
                onClick={() =>
                    setValues(Object.fromEntries(Object.entries(item.known).map(([k, v]) => [k, String(v)])))
                }
            >
                恢復原題數值
            </button>
            <p>未知量：{item.target}</p>
            {content}
        </section>
    );
}

function CustomLab({record}: {record: Knowledge}) {
    const [target, setTarget] = useState(record.kind === 'formula' ? record.directions[0].output : '');
    const [values, setValues] = useState<Record<string, string>>({});
    const [confirmed, setConfirmed] = useState(false);
    if (record.kind === 'concept')
        return (
            <div className="space-y-2">
                <p>
                    {record.from} → {record.relation} → {record.to}
                </p>
                <p>{record.conditions}</p>
            </div>
        );
    const known = Object.fromEntries(
        Object.entries(values)
            .filter(([k, v]) => k !== target && v.trim() !== '')
            .map(([k, v]) => [k, Number(v)])
    );
    let outcome: ReturnType<typeof solveKnowledge> | undefined;
    let errorText = '';
    if (confirmed) {
        try {
            outcome = solveKnowledge(record, known, target, true);
        } catch (error) {
            errorText = error instanceof Error ? error.message : '求解失敗';
        }
    }
    const result = !confirmed ? null : errorText ? (
        <p role="alert">{errorText}</p>
    ) : outcome?.status === 'solved' ? (
        <div>
            <p className="font-bold">
                {target} = {fmt(outcome.value)} {outcome.unit}
            </p>
            {outcome.steps.map((s, i) => (
                <p key={i}>
                    {s.output} = {s.expression} → {fmt(s.value)} {s.unit}
                </p>
            ))}
        </div>
    ) : (
        <p>已知條件不足。</p>
    );
    return (
        <div className="space-y-2">
            <p>{record.conditions}</p>
            <label>
                求解目標
                <select className={control} value={target} onChange={(e) => setTarget(e.target.value)}>
                    {[...new Set(record.directions.map((d) => d.output))].map((k) => (
                        <option key={k}>{k}</option>
                    ))}
                </select>
            </label>
            {record.variables
                .filter((v) => v.id !== target)
                .map((v) => (
                    <label key={v.id}>
                        {v.name} {v.id}（{v.unit}；{v.domain}）
                        <input
                            className={control}
                            type="number"
                            step="any"
                            placeholder="留空則未知"
                            value={values[v.id] ?? ''}
                            onChange={(e) => setValues((old) => ({...old, [v.id]: e.target.value}))}
                        />
                    </label>
                ))}
            <label className="block">
                <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />{' '}
                已確認適用條件及單位
            </label>
            {result}
        </div>
    );
}
function loadLibrary(storageKey: string): Knowledge[] {
    try {
        const data = localStorage.getItem(storageKey);
        return data ? validateLibrary(JSON.parse(data)) : validateLibrary(examples);
    } catch {
        return validateLibrary(examples);
    }
}
function Library({profileId}: {profileId: string}) {
    const storageKey = 'certdojo-knowledge-v1:' + profileId;
    const [records, setRecords] = useState(() => loadLibrary(storageKey));
    const [draft, setDraft] = useState(() => JSON.stringify(records[0] ?? examples[0], null, 2));
    const [selected, setSelected] = useState(records[0]?.id ?? '');
    const [formSeed, setFormSeed] = useState(records[0] ?? examples[0]);
    const [notice, setNotice] = useState('');
    const current = records.find((r) => r.id === selected);
    const persist = (next: Knowledge[]) => {
        localStorage.setItem(storageKey, JSON.stringify(next));
        setRecords(next);
    };
    function save(raw: unknown) {
        try {
            const item = validateKnowledge(raw);
            const next = validateLibrary([...records.filter((r) => r.id !== item.id), item]);
            persist(next);
            setSelected(item.id);
            setFormSeed(item);
            setDraft(JSON.stringify(item, null, 2));
            setNotice('已儲存自訂知識');
        } catch (error) {
            setNotice(error instanceof Error ? error.message : '儲存失敗');
        }
    }
    function remove() {
        if (!current || !window.confirm('刪除這筆自訂知識？')) return;
        try {
            const next = records.filter((r) => r.id !== current.id);
            persist(next);
            setSelected(next[0]?.id ?? '');
            setDraft(JSON.stringify(next[0] ?? examples[0], null, 2));
            setFormSeed(next[0] ?? examples[0]);
            setNotice('已刪除');
        } catch (error) {
            setNotice(String(error));
        }
    }
    return (
        <section className="space-y-3 border rounded p-4">
            <h2 className="font-bold">自訂知識庫</h2>
            <p className="text-sm">
                依使用者 profile 本機保存；自訂公式與官方答案隔離。使用 ASCII 變數及 + − * / ^ ( )（減號請輸入
                -）。單位與適用條件由使用者確認，不做自動因次分析。
            </p>
            <select
                className={control}
                value={selected}
                onChange={(e) => {
                    const r = records.find((v) => v.id === e.target.value);
                    if (r) {
                        setSelected(r.id);
                        setFormSeed(r);
                        setDraft(JSON.stringify(r, null, 2));
                    }
                }}
            >
                <option value="">選擇知識</option>
                {records.map((r) => (
                    <option key={r.id} value={r.id}>
                        {r.name}
                    </option>
                ))}
            </select>
            <div className="flex flex-wrap gap-3">
                {examples.map((r) => (
                    <button
                        className="underline"
                        key={r.id}
                        onClick={() => {
                            const next = {...r, id: r.id + 'New'};
                            setFormSeed(next);
                            setDraft(JSON.stringify(next, null, 2));
                        }}
                    >
                        新增{r.kind === 'formula' ? '公式' : '概念'}範例
                    </button>
                ))}
                <button className="underline" onClick={remove}>
                    刪除選取
                </button>
            </div>
            <details open>
                <summary>表單編輯（公式／概念）</summary>
                <KnowledgeFields key={JSON.stringify(formSeed)} record={formSeed} onApply={save} />
            </details>
            <details>
                <summary>進階 JSON 編輯</summary>
                <label>
                    知識名稱、物理量、單位、方向、條件、原題 ID（JSON）
                    <textarea
                        className={control + ' font-mono text-xs'}
                        rows={18}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                    />
                </label>
                <button
                    className="btn-primary"
                    onClick={() => {
                        try {
                            save(JSON.parse(draft));
                        } catch (error) {
                            setNotice(String(error));
                        }
                    }}
                >
                    驗證並儲存 JSON
                </button>
            </details>
            <details>
                <summary>匯入／匯出整份自訂知識庫</summary>
                <button
                    className="underline"
                    onClick={() => {
                        setDraft(JSON.stringify(records, null, 2));
                        setNotice('可複製 JSON 備份');
                    }}
                >
                    匯出至文字欄
                </button>
                <button
                    className="underline ml-4"
                    onClick={() => {
                        try {
                            const next = validateLibrary(JSON.parse(draft));
                            if (window.confirm('取代本 profile 自訂知識庫？')) {
                                persist(next);
                                setSelected(next[0]?.id ?? '');
                                setFormSeed(next[0] ?? examples[0]);
                                setNotice('已匯入');
                            }
                        } catch (error) {
                            setNotice(String(error));
                        }
                    }}
                >
                    從文字欄匯入
                </button>
            </details>
            {notice && <p role="status">{notice}</p>}
            {current && (
                <div className="border-t pt-3">
                    <p>原題索引：{current.questionIds.join('、') || '未連結'}</p>
                    <CustomLab key={JSON.stringify(current)} record={current} />
                </div>
            )}
        </section>
    );
}
export function KnowledgePage() {
    const profileId = useQuizStore((s) => s.activeProfileId);
    return (
        <main className="max-w-3xl mx-auto p-4 md:p-8 space-y-4">
            <Link to="/" className="underline">
                返回練習
            </Link>
            <h1 className="text-2xl font-bold">電學知識與推演</h1>
            <BuiltinLab />
            <Library key={profileId} profileId={profileId} />
        </main>
    );
}
