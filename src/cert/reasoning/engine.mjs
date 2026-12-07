// Port of 36-C0/C1: canonical units; model-specific rules and backward AND/OR proofs.
// Magnitudes only; not a general AC phasor solver or arbitrary network simulator.
export const units = {
    V: 'V',
    I: 'A',
    R: 'Ω',
    P: 'W',
    t: 's',
    E: 'J',
    EWh: 'Wh',
    EkWh: 'kWh',
    V1: 'V',
    V2: 'V',
    N1: 'turn',
    N2: 'turn',
    I1: 'A',
    I2: 'A',
    R1: 'Ω',
    R2: 'Ω',
    R3: 'Ω',
    I3: 'A',
    X: 'Ω',
    Z: 'Ω',
    S: 'VA',
    ctPrimary: 'A',
    ctSecondary: 'A',
    ctRatedPrimary: 'A',
    ctRatedSecondary: 'A',
    ptPrimary: 'V',
    ptSecondary: 'V',
    ctRatio: '',
    ptRatio: '',
    multiplier: '',
    meterI: 'A',
    meterR: 'Ω',
    meterV: 'V',
    shuntI: 'A',
    shuntR: 'Ω',
    totalI: 'A',
    totalV: 'V',
    seriesR: 'Ω',
    reading: 'Ω',
    range: '',
    f: 'Hz',
    poles: '',
    Ns: 'rpm',
    Nr: 'rpm',
    slip: '',
    slipPct: '%',
    fr: 'Hz',
    scale: '',
    drawingMm: 'mm',
    actualMm: 'mm',
    actualM: 'm'
};
const rule = (id, models, output, inputs, expression, fn, guard = () => true) => ({
    id,
    models,
    output,
    inputs,
    expression,
    fn,
    guard
});
const nz =
    (...keys) =>
    (v) =>
        keys.every((k) => v[k] !== 0);
const dc = ['dc', 'series', 'parallel', 'parallel3'];
const p = ['parallel', 'parallel3'];
const tr = ['ideal-transformer'];
const mot = ['motor'];
const sh = ['shunt'];
const vm = ['voltmeter'];
export const rules = [
    rule('ohm.I', dc, 'I', ['V', 'R'], 'I = V / R', (v) => v.V / v.R, nz('R')),
    rule('ohm.V', dc, 'V', ['I', 'R'], 'V = I × R', (v) => v.I * v.R),
    rule('ohm.R', dc, 'R', ['V', 'I'], 'R = V / I', (v) => v.V / v.I, nz('I')),
    rule('power.P', dc, 'P', ['V', 'I'], 'P = V × I', (v) => v.V * v.I),
    rule('power.V', dc, 'V', ['P', 'I'], 'V = P / I', (v) => v.P / v.I, nz('I')),
    rule('power.I', dc, 'I', ['P', 'V'], 'I = P / V', (v) => v.P / v.V, nz('V')),
    rule('joule.P', dc, 'P', ['I', 'R'], 'P = I² × R', (v) => v.I ** 2 * v.R),
    rule('joule.direct', dc, 'P', ['V', 'R'], 'P = V² / R', (v) => v.V ** 2 / v.R, nz('R')),
    rule('energy.E', dc, 'E', ['P', 't'], 'E = P × t', (v) => v.P * v.t),
    rule('energy.P', dc, 'P', ['E', 't'], 'P = E / t', (v) => v.E / v.t, nz('t')),
    rule('energy.t', dc, 't', ['E', 'P'], 't = E / P', (v) => v.E / v.P, nz('P')),
    rule('energy.Wh', dc, 'EWh', ['E'], 'Wh = J / 3600', (v) => v.E / 3600),
    rule('energy.J', dc, 'E', ['EWh'], 'J = Wh × 3600', (v) => v.EWh * 3600),
    rule('energy.kWh', dc, 'EkWh', ['EWh'], 'kWh = Wh / 1000', (v) => v.EWh / 1000),
    rule('energy.fromkWh', dc, 'EWh', ['EkWh'], 'Wh = kWh × 1000', (v) => v.EkWh * 1000),
    rule('ratio.V2', tr, 'V2', ['V1', 'N1', 'N2'], 'V₂ = V₁ × N₂ / N₁', (v) => (v.V1 * v.N2) / v.N1, nz('N1')),
    rule('ratio.V1', tr, 'V1', ['V2', 'N1', 'N2'], 'V₁ = V₂ × N₁ / N₂', (v) => (v.V2 * v.N1) / v.N2, nz('N2')),
    rule('ratio.N2', tr, 'N2', ['V1', 'V2', 'N1'], 'N₂ = V₂ × N₁ / V₁', (v) => (v.V2 * v.N1) / v.V1, nz('V1')),
    rule('ratio.N1', tr, 'N1', ['V1', 'V2', 'N2'], 'N₁ = V₁ × N₂ / V₂', (v) => (v.V1 * v.N2) / v.V2, nz('V2')),
    rule('ratio.I2', tr, 'I2', ['I1', 'N1', 'N2'], 'I₂ = I₁ × N₁ / N₂', (v) => (v.I1 * v.N1) / v.N2, nz('N2')),
    rule('ratio.I1', tr, 'I1', ['I2', 'N1', 'N2'], 'I₁ = I₂ × N₂ / N₁', (v) => (v.I2 * v.N2) / v.N1, nz('N1')),
    rule('parallel.R', ['parallel'], 'R', ['R1', 'R2'], 'R = 1 / (1/R₁ + 1/R₂)', (v) => 1 / (1 / v.R1 + 1 / v.R2)),
    rule('parallel.I1', p, 'I1', ['V', 'R1'], 'I₁ = V / R₁', (v) => v.V / v.R1),
    rule('parallel.I2', p, 'I2', ['V', 'R2'], 'I₂ = V / R₂', (v) => v.V / v.R2),
    rule('parallel.I', ['parallel'], 'I', ['I1', 'I2'], 'I = I₁ + I₂', (v) => v.I1 + v.I2),
    rule(
        'parallel3.R',
        ['parallel3'],
        'R',
        ['R1', 'R2', 'R3'],
        'R = 1 / (1/R₁ + 1/R₂ + 1/R₃)',
        (v) => 1 / (1 / v.R1 + 1 / v.R2 + 1 / v.R3)
    ),
    rule('parallel3.I3', ['parallel3'], 'I3', ['V', 'R3'], 'I₃ = V / R₃', (v) => v.V / v.R3),
    rule('parallel3.I', ['parallel3'], 'I', ['I1', 'I2', 'I3'], 'I = I₁ + I₂ + I₃', (v) => v.I1 + v.I2 + v.I3),
    rule('series.R', ['series'], 'R', ['R1', 'R2'], 'R = R₁ + R₂', (v) => v.R1 + v.R2),
    rule('impedance.Z', ['series-ac'], 'Z', ['R', 'X'], '|Z| = √(R² + X²)', (v) => Math.hypot(v.R, v.X)),
    rule(
        'ct.ratio',
        ['ct', 'ct-pt'],
        'ctRatio',
        ['ctRatedPrimary', 'ctRatedSecondary'],
        'CT 倍率 = 一次額定電流 / 二次額定電流',
        (v) => v.ctRatedPrimary / v.ctRatedSecondary
    ),
    rule(
        'ct.primary',
        ['ct'],
        'ctPrimary',
        ['ctSecondary', 'ctRatio'],
        '一次電流 = 二次電流 × CT 倍率',
        (v) => v.ctSecondary * v.ctRatio
    ),
    rule(
        'ct.secondary',
        ['ct'],
        'ctSecondary',
        ['ctPrimary', 'ctRatio'],
        '二次電流 = 一次電流 / CT 倍率',
        (v) => v.ctPrimary / v.ctRatio
    ),
    rule('ct.burden', ['ct-burden'], 'S', ['I', 'Z'], 'S = I² × |Z|', (v) => v.I ** 2 * v.Z),
    rule(
        'pt.ratio',
        ['ct-pt'],
        'ptRatio',
        ['ptPrimary', 'ptSecondary'],
        'PT 倍率 = 一次額定電壓 / 二次額定電壓',
        (v) => v.ptPrimary / v.ptSecondary
    ),
    rule(
        'ctpt.multiplier',
        ['ct-pt'],
        'multiplier',
        ['ctRatio', 'ptRatio'],
        '總倍率 = CT 倍率 × PT 倍率',
        (v) => v.ctRatio * v.ptRatio
    ),
    rule(
        'shunt.meterV',
        sh,
        'meterV',
        ['meterI', 'meterR'],
        '表頭壓降 = 表頭電流 × 表頭內阻',
        (v) => v.meterI * v.meterR
    ),
    rule(
        'shunt.branchI',
        sh,
        'shuntI',
        ['totalI', 'meterI'],
        '分流電流 = 總電流 − 表頭電流',
        (v) => v.totalI - v.meterI
    ),
    rule(
        'shunt.R',
        sh,
        'shuntR',
        ['meterV', 'shuntI'],
        '分流電阻 = 表頭壓降 / 分流電流',
        (v) => v.meterV / v.shuntI,
        nz('shuntI')
    ),
    rule('shunt.I', sh, 'shuntI', ['meterV', 'shuntR'], '分流電流 = 表頭壓降 / 分流電阻', (v) => v.meterV / v.shuntR),
    rule(
        'shunt.totalI',
        sh,
        'totalI',
        ['meterI', 'shuntI'],
        '總電流 = 表頭電流 + 分流電流',
        (v) => v.meterI + v.shuntI
    ),
    rule(
        'voltmeter.I',
        vm,
        'meterI',
        ['meterV', 'meterR'],
        '滿刻度電流 = 原量程 / 表頭內阻',
        (v) => v.meterV / v.meterR
    ),
    rule(
        'voltmeter.R',
        vm,
        'seriesR',
        ['totalV', 'meterI', 'meterR'],
        '外加電阻 = 新量程 / 滿刻度電流 − 表頭內阻',
        (v) => v.totalV / v.meterI - v.meterR,
        nz('meterI')
    ),
    rule(
        'voltmeter.direct',
        vm,
        'seriesR',
        ['totalV', 'meterV', 'meterR'],
        '外加電阻 = 表頭內阻 × (新量程 / 原量程 − 1)',
        (v) => v.meterR * (v.totalV / v.meterV - 1),
        nz('meterV')
    ),
    rule(
        'meter.range',
        ['ohmmeter'],
        'R',
        ['reading', 'range'],
        '實際電阻 = 指針讀值 × 倍率',
        (v) => v.reading * v.range
    ),
    rule('motor.Ns', mot, 'Ns', ['f', 'poles'], 'Ns = 120f / 極數', (v) => (120 * v.f) / v.poles),
    rule('motor.slip', mot, 'slip', ['Ns', 'Nr'], 's = (Ns − Nr) / Ns', (v) => (v.Ns - v.Nr) / v.Ns, nz('Ns')),
    rule('motor.slipPct', mot, 'slipPct', ['slip'], '轉差百分比 = s × 100', (v) => v.slip * 100),
    rule('motor.fr', mot, 'fr', ['slip', 'f'], 'fr = s × f', (v) => v.slip * v.f),
    rule('motor.Nr', mot, 'Nr', ['Ns', 'slip'], 'Nr = Ns × (1 − s)', (v) => v.Ns * (1 - v.slip)),
    rule('motor.poles', mot, 'poles', ['Ns', 'f'], '極數 = 120f / Ns', (v) => (120 * v.f) / v.Ns, nz('Ns')),
    rule(
        'scale.actual',
        ['scale'],
        'actualMm',
        ['drawingMm', 'scale'],
        '實際長度 = 圖面長度 × 比例尺分母',
        (v) => v.drawingMm * v.scale
    ),
    rule('scale.m', ['scale'], 'actualM', ['actualMm'], 'm = mm / 1000', (v) => v.actualMm / 1000)
];
const positive = new Set([
    'R1',
    'R2',
    'R3',
    'N1',
    'N2',
    'ctRatedPrimary',
    'ctRatedSecondary',
    'ptPrimary',
    'ptSecondary',
    'ctRatio',
    'ptRatio',
    'meterR',
    'shuntR',
    'range',
    'poles',
    'Ns',
    'scale',
    'f'
]);
function valid(key, value, model) {
    if (!Number.isFinite(value) || value < 0 || (positive.has(key) && value === 0)) return false;
    if (key === 'R' && dc.includes(model) && value <= 0) return false;
    if (key === 'poles' && (!Number.isInteger(value) || value % 2 !== 0)) return false;
    if ((key === 'slip' && value > 1) || (key === 'slipPct' && value > 100)) return false;
    return true;
}
const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

export function solve(problem, {maxStates = 20000, maxPaths = 12} = {}) {
    const {model, known, target} = problem;
    const active = rules.filter((r) => r.models.includes(model));
    const allowed = new Set(active.flatMap((r) => [r.output, ...r.inputs]));
    if (!active.length || !known || typeof known !== 'object' || !allowed.has(target)) throw Error('invalid contract');
    for (const [k, v] of Object.entries(known)) {
        if (!allowed.has(k) || !valid(k, v, model)) throw Error('invalid known: ' + k);
    }
    if (Object.hasOwn(known, target)) throw Error('target already given');
    const closure = {...known};
    let changed = true;
    while (changed) {
        changed = false;
        for (const r of active) {
            if (!r.inputs.every((k) => Object.hasOwn(closure, k)) || !r.guard(closure)) continue;
            const n = r.fn(closure);
            if (!valid(r.output, n, model)) throw Error('invalid derived: ' + r.id);
            if (Object.hasOwn(closure, r.output)) {
                if (!close(n, closure[r.output])) throw Error('inconsistent constraints: ' + r.id);
            } else {
                closure[r.output] = n;
                changed = true;
            }
        }
    }
    let visited = 0,
        truncated = false;
    function pull(k, stack) {
        if (++visited > maxStates) {
            truncated = true;
            return [];
        }
        if (Object.hasOwn(known, k)) return [[]];
        if (stack.includes(k)) return [];
        const out = [];
        for (const r of active.filter((x) => x.output === k)) {
            let combos = [[]];
            for (const input of r.inputs) {
                const branches = pull(input, [...stack, k]);
                const next = [];
                for (const a of combos)
                    for (const b of branches) {
                        if (next.length >= maxPaths * 4) {
                            truncated = true;
                            break;
                        }
                        next.push([...a, ...b]);
                    }
                combos = next;
                if (!combos.length) break;
            }
            for (const steps of combos) {
                const merged = [...new Map(steps.map((s) => [s.output, s])).values()];
                const vals = {...known};
                let ok = true;
                for (const s of merged) {
                    if (!s.inputs.every((x) => Object.hasOwn(vals, x)) || !s.guard(vals)) {
                        ok = false;
                        break;
                    }
                    vals[s.output] = s.fn(vals);
                }
                if (ok && r.inputs.every((x) => Object.hasOwn(vals, x)) && r.guard(vals) && valid(k, r.fn(vals), model))
                    out.push([...merged, r]);
            }
        }
        return out;
    }
    const paths = [],
        seen = new Set();
    for (const steps of pull(target, [])) {
        const key = steps
            .map((s) => s.id)
            .sort()
            .join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        const vals = {...known};
        const trace = steps.map((s) => {
            const inputs = Object.fromEntries(s.inputs.map((k) => [k, vals[k]]));
            const value = s.fn(vals);
            vals[s.output] = value;
            return {rule: s.id, expression: s.expression, inputs, output: s.output, value, unit: units[s.output]};
        });
        paths.push({value: vals[target], steps: trace});
    }
    paths.sort((a, b) => a.steps.length - b.steps.length);
    if (paths.length > maxPaths) truncated = true;
    return {
        status: paths.length ? 'solved' : Object.hasOwn(closure, target) ? 'search-limit' : 'underdetermined',
        target,
        unit: units[target],
        paths: paths.slice(0, maxPaths),
        truncated
    };
}
