import {useState} from 'react';
import type {Knowledge, Domain} from '../cert/reasoning/knowledge.mjs';

const inputClass = 'w-full rounded border border-slate-400 bg-white dark:bg-slate-800 p-2';

export function KnowledgeFields({record, onApply}: {record: Knowledge; onApply: (item: Knowledge) => void}) {
    const [item, setItem] = useState(record);
    const [ids, setIds] = useState(record.questionIds.join(', '));
    return (
        <div className="space-y-2 p-2">
            <label className="block">
                知識 ID
                <input
                    className={inputClass}
                    value={item.id}
                    onChange={(e) => setItem({...item, id: e.target.value})}
                />
            </label>
            <label className="block">
                名稱
                <input
                    className={inputClass}
                    value={item.name}
                    onChange={(e) => setItem({...item, name: e.target.value})}
                />
            </label>
            <label className="block">
                適用條件
                <textarea
                    className={inputClass}
                    value={item.conditions}
                    onChange={(e) => setItem({...item, conditions: e.target.value})}
                />
            </label>
            <label className="block">
                原題 ID（逗號分隔）
                <input className={inputClass} value={ids} onChange={(e) => setIds(e.target.value)} />
            </label>
            {item.kind === 'formula' ? (
                <>
                    <p className="font-semibold">物理量</p>
                    {item.variables.map((v, i) => (
                        <div key={i} className="rounded border p-2 space-y-1">
                            <label className="block">
                                符號
                                <input
                                    className={inputClass}
                                    value={v.id}
                                    onChange={(e) =>
                                        setItem({
                                            ...item,
                                            variables: item.variables.map((x, j) =>
                                                j === i ? {...x, id: e.target.value} : x
                                            )
                                        })
                                    }
                                />
                            </label>
                            <label className="block">
                                物理量名稱
                                <input
                                    className={inputClass}
                                    value={v.name}
                                    onChange={(e) =>
                                        setItem({
                                            ...item,
                                            variables: item.variables.map((x, j) =>
                                                j === i ? {...x, name: e.target.value} : x
                                            )
                                        })
                                    }
                                />
                            </label>
                            <label className="block">
                                單位
                                <input
                                    className={inputClass}
                                    value={v.unit}
                                    onChange={(e) =>
                                        setItem({
                                            ...item,
                                            variables: item.variables.map((x, j) =>
                                                j === i ? {...x, unit: e.target.value} : x
                                            )
                                        })
                                    }
                                />
                            </label>
                            <label className="block">
                                數值域
                                <select
                                    className={inputClass}
                                    value={v.domain}
                                    onChange={(e) =>
                                        setItem({
                                            ...item,
                                            variables: item.variables.map((x, j) =>
                                                j === i ? {...x, domain: e.target.value as Domain} : x
                                            )
                                        })
                                    }
                                >
                                    <option value="any">任意有限值</option>
                                    <option value="nonnegative">非負</option>
                                    <option value="positive">正值</option>
                                </select>
                            </label>
                            <button
                                type="button"
                                className="underline"
                                onClick={() => setItem({...item, variables: item.variables.filter((_, j) => j !== i)})}
                            >
                                移除物理量
                            </button>
                        </div>
                    ))}
                    <button
                        type="button"
                        className="underline"
                        disabled={item.variables.length >= 16}
                        onClick={() =>
                            setItem({
                                ...item,
                                variables: [...item.variables, {id: '', name: '', unit: '', domain: 'any'}]
                            })
                        }
                    >
                        新增物理量
                    </button>
                    <p className="font-semibold">求解方向</p>
                    {item.directions.map((d, i) => (
                        <div key={i} className="rounded border p-2 space-y-1">
                            <label className="block">
                                未知量
                                <input
                                    className={inputClass}
                                    value={d.output}
                                    onChange={(e) =>
                                        setItem({
                                            ...item,
                                            directions: item.directions.map((x, j) =>
                                                j === i ? {...x, output: e.target.value} : x
                                            )
                                        })
                                    }
                                />
                            </label>
                            <label className="block">
                                右側算式
                                <input
                                    className={inputClass}
                                    value={d.expression}
                                    onChange={(e) =>
                                        setItem({
                                            ...item,
                                            directions: item.directions.map((x, j) =>
                                                j === i ? {...x, expression: e.target.value} : x
                                            )
                                        })
                                    }
                                />
                            </label>
                            <button
                                type="button"
                                className="underline"
                                onClick={() =>
                                    setItem({...item, directions: item.directions.filter((_, j) => j !== i)})
                                }
                            >
                                移除方向
                            </button>
                        </div>
                    ))}
                    <button
                        type="button"
                        className="underline"
                        disabled={item.directions.length >= 24}
                        onClick={() =>
                            setItem({...item, directions: [...item.directions, {output: '', expression: ''}]})
                        }
                    >
                        新增求解方向
                    </button>
                </>
            ) : (
                <>
                    <label className="block">
                        來源概念
                        <input
                            className={inputClass}
                            value={item.from}
                            onChange={(e) => setItem({...item, from: e.target.value})}
                        />
                    </label>
                    <label className="block">
                        關係
                        <input
                            className={inputClass}
                            value={item.relation}
                            onChange={(e) => setItem({...item, relation: e.target.value})}
                        />
                    </label>
                    <label className="block">
                        目標概念
                        <textarea
                            className={inputClass}
                            value={item.to}
                            onChange={(e) => setItem({...item, to: e.target.value})}
                        />
                    </label>
                </>
            )}
            <button
                type="button"
                className="btn-primary"
                onClick={() => onApply({...item, questionIds: ids.split(/[,，\s]+/).filter(Boolean)})}
            >
                驗證並儲存表單
            </button>
        </div>
    );
}
