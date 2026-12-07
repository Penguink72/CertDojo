import {solve, units} from '../cert/reasoning/engine.mjs';
import {contractForQuestion} from '../cert/reasoning/officialCases.mjs';
import type {Question} from '../types';

const display = (n: number) => Number(n.toPrecision(9)).toString();

export function ReasoningSteps({question}: {question: Question}) {
    const contract = contractForQuestion(question);
    if (!contract) return null;
    let result;
    try {
        result = solve(contract);
    } catch {
        return null;
    }
    if (result.status !== 'solved') return null;
    return (
        <details className="mt-3 rounded border p-3 text-sm">
            <summary className="cursor-pointer font-medium">規則引擎解題（{result.paths.length} 條路徑）</summary>
            {contract.note && <p className="mt-2">{contract.note}</p>}
            <p className="mt-2">
                已知：
                {Object.entries(contract.known)
                    .map(([key, value]) => key + ' = ' + display(value) + ' ' + units[key])
                    .join('、')}
            </p>
            <p>求：{result.target}</p>
            {result.paths.map((path, i) => (
                <div key={i} className="mt-3 space-y-1 border-t pt-2">
                    <p className="font-medium">路徑 {i + 1}</p>
                    {path.steps.map((step, j) => (
                        <div key={j}>
                            <p>{step.expression}</p>
                            <p className="text-xs">
                                {Object.entries(step.inputs)
                                    .map(([key, value]) => key + ' = ' + display(value) + ' ' + units[key])
                                    .join('、')}
                            </p>
                            <p>
                                {step.output} = {display(step.value)} {step.unit}
                            </p>
                        </div>
                    ))}
                </div>
            ))}
            {result.truncated && <p>搜尋有上限，未必列出全部解法。</p>}
        </details>
    );
}
