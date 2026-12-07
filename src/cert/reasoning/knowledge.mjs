// User-authored rules are deliberately separate from official B0 proofs.
// Restricted arithmetic; never execute user text as JavaScript.
const identifier = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;
const reserved = new Set(['constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']);
function key(value) {
    return typeof value === 'string' && identifier.test(value) && !reserved.has(value);
}
function requireText(value, max, label) {
    if (typeof value !== 'string' || !value.trim() || value.length > max) throw Error(label + ' 無效');
    return value.trim();
}
export function compileExpression(expression, variables) {
    requireText(expression, 240, '公式');
    const tokens = expression.match(/\d+(?:\.\d+)?|[A-Za-z][A-Za-z0-9_]*|[+\-*/^()]|\s+/g) ?? [];
    if (tokens.join('') !== expression) throw Error('不支援的公式字元');
    const ts = tokens.filter((t) => !/^\s+$/.test(t));
    if (ts.length > 100) throw Error('公式過長');
    let pos = 0;
    const inputs = new Set();
    const take = () => ts[pos++];
    function atom() {
        const t = take();
        if (t === '(') {
            const fn = add();
            if (take() !== ')') throw Error('括號不完整');
            return fn;
        }
        if (/^\d/.test(t ?? '')) {
            const n = Number(t);
            return () => n;
        }
        if (key(t) && variables.includes(t)) {
            inputs.add(t);
            return (v) => {
                if (!Object.hasOwn(v, t) || !Number.isFinite(v[t])) throw Error('缺少物理量 ' + t);
                return v[t];
            };
        }
        throw Error('未知變數或語法：' + (t ?? '結尾'));
    }
    function power() {
        const a = atom();
        if (ts[pos] === '^') {
            take();
            const b = unary();
            return (v) => a(v) ** b(v);
        }
        return a;
    }
    function unary() {
        if (ts[pos] === '+' || ts[pos] === '-') {
            const sign = take() === '-' ? -1 : 1;
            const fn = unary();
            return (v) => sign * fn(v);
        }
        return power();
    }
    function mul() {
        let a = unary();
        while (ts[pos] === '*' || ts[pos] === '/') {
            const op = take(),
                left = a,
                right = unary();
            a = (v) => {
                const b = right(v);
                if (op === '/' && b === 0) throw new RangeError('除數為零');
                return op === '*' ? left(v) * b : left(v) / b;
            };
        }
        return a;
    }
    function add() {
        let a = mul();
        while (ts[pos] === '+' || ts[pos] === '-') {
            const op = take(),
                left = a,
                right = mul();
            a = (v) => (op === '+' ? left(v) + right(v) : left(v) - right(v));
        }
        return a;
    }
    const fn = add();
    if (pos !== ts.length) throw Error('公式末尾有未解析內容');
    return {
        inputs: [...inputs],
        evaluate: (v) => {
            const result = fn(v);
            if (!Number.isFinite(result)) throw Error('非有限數值');
            return result;
        }
    };
}

export function validateKnowledge(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !key(raw.id)) throw Error('知識 ID 無效');
    const base = {
        id: raw.id,
        name: requireText(raw.name, 100, '名稱'),
        conditions: requireText(raw.conditions, 1000, '適用條件')
    };
    if (
        !Array.isArray(raw.questionIds) ||
        raw.questionIds.length > 100 ||
        !raw.questionIds.every((id) => typeof id === 'string' && /^00700-\d{2}-\d{3}$/.test(id))
    )
        throw Error('原題 ID 無效');
    base.questionIds = [...new Set(raw.questionIds)];
    if (raw.kind === 'concept') {
        return {
            ...base,
            kind: 'concept',
            relation: requireText(raw.relation, 100, '關係類型'),
            from: requireText(raw.from, 200, '來源概念'),
            to: requireText(raw.to, 1000, '目標概念')
        };
    }
    if (
        raw.kind !== 'formula' ||
        !Array.isArray(raw.variables) ||
        raw.variables.length < 2 ||
        raw.variables.length > 16 ||
        !Array.isArray(raw.directions) ||
        !raw.directions.length ||
        raw.directions.length > 24
    )
        throw Error('公式結構無效');
    const variables = raw.variables.map((v) => {
        if (!v || !key(v.id)) throw Error('物理量 ID 無效');
        if (typeof v.unit !== 'string' || v.unit.length > 24) throw Error('單位無效');
        if (v.domain !== 'any' && v.domain !== 'nonnegative' && v.domain !== 'positive') throw Error('數值域無效');
        return {id: v.id, name: requireText(v.name, 80, '物理量名稱'), unit: v.unit, domain: v.domain};
    });
    const ids = variables.map((v) => v.id);
    if (new Set(ids).size !== ids.length) throw Error('物理量重複');
    const directions = raw.directions.map((d) => {
        if (!d || !ids.includes(d.output)) throw Error('求解目標無效');
        const expression = requireText(d.expression, 240, '公式');
        const compiled = compileExpression(expression, ids);
        if (!compiled.inputs.length || compiled.inputs.includes(d.output)) throw Error('公式須有輸入且不能自我引用');
        return {output: d.output, expression};
    });
    if (new Set(directions.map((d) => d.output + '=' + d.expression)).size !== directions.length)
        throw Error('公式重複');
    return {...base, kind: 'formula', variables, directions};
}

export function validateLibrary(raw) {
    if (!Array.isArray(raw) || raw.length > 100) throw Error('知識庫最多 100 筆');
    const records = raw.map(validateKnowledge);
    if (new Set(records.map((r) => r.id)).size !== records.length) throw Error('知識 ID 重複');
    return records;
}

// One user relation at a time, explicit directed formulas; no mixing into official models.
export function solveKnowledge(raw, known, target, confirmed) {
    const record = validateKnowledge(raw);
    if (record.kind !== 'formula' || confirmed !== true) throw Error('請確認適用條件');
    const variables = new Map(record.variables.map((v) => [v.id, v]));
    const valid = (id, n) => {
        const v = variables.get(id);
        return !!v && Number.isFinite(n) && (v.domain === 'any' || (v.domain === 'positive' ? n > 0 : n >= 0));
    };
    if (!variables.has(target) || Object.hasOwn(known, target) || !Object.entries(known).every(([k, v]) => valid(k, v)))
        throw Error('已知量或未知量無效');
    const values = {...known},
        steps = [];
    const rules = record.directions.map((d) => ({...d, ...compileExpression(d.expression, [...variables.keys()])}));
    let changed = true;
    while (changed) {
        changed = false;
        for (const r of rules) {
            if (!r.inputs.every((k) => Object.hasOwn(values, k))) continue;
            let n;
            try {
                n = r.evaluate(values);
            } catch (error) {
                // A reverse direction can be undefined even when a forward proof is valid.
                if (error instanceof RangeError && error.message === '除數為零') continue;
                throw error;
            }
            if (!valid(r.output, n)) throw Error('推導超出數值域：' + r.output);
            if (Object.hasOwn(values, r.output)) {
                if (Math.abs(values[r.output] - n) > 1e-9 * Math.max(1, Math.abs(n), Math.abs(values[r.output])))
                    throw Error('公式或已知量矛盾：' + r.output);
            } else {
                values[r.output] = n;
                steps.push({
                    output: r.output,
                    expression: r.expression,
                    inputs: Object.fromEntries(r.inputs.map((k) => [k, values[k]])),
                    value: n,
                    unit: variables.get(r.output).unit
                });
                changed = true;
            }
        }
    }
    if (!Object.hasOwn(values, target)) return {status: 'underdetermined', steps: []};
    const needed = new Set([target]);
    const trace = steps
        .slice()
        .reverse()
        .filter((s) => {
            if (!needed.has(s.output)) return false;
            for (const k of Object.keys(s.inputs)) needed.add(k);
            return true;
        })
        .reverse();
    return {status: 'solved', value: values[target], unit: variables.get(target).unit, steps: trace};
}
export const examples = [
    {
        id: 'myOhm',
        kind: 'formula',
        name: '歐姆定律（自訂範例）',
        conditions: '同一個理想歐姆電阻、R > 0，使用 V、A、Ω。',
        questionIds: ['00700-03-036'],
        variables: [
            {id: 'V', name: '電壓', unit: 'V', domain: 'nonnegative'},
            {id: 'I', name: '電流', unit: 'A', domain: 'nonnegative'},
            {id: 'R', name: '電阻', unit: 'Ω', domain: 'positive'}
        ],
        directions: [
            {output: 'V', expression: 'I*R'},
            {output: 'I', expression: 'V/R'},
            {output: 'R', expression: 'V/I'}
        ]
    },
    {
        id: 'breakerAT',
        kind: 'concept',
        name: 'AT 與斷路器',
        conditions: '模殼式無熔線斷路器的名詞辨識。',
        questionIds: ['00700-08-002'],
        from: 'AT',
        relation: '表示',
        to: '跳脫容量（與 AF 框架容量、IC 啟斷容量區別）'
    }
];
