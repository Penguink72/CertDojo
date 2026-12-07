export const COMMON_TOPICS = ['90006-01', '90007-02', '90008-03', '90009-04'];

function eligible(question) {
    return (
        question.type === 'multiple_choice' &&
        question.choices.length === 4 &&
        Number.isInteger(question.answerIndex) &&
        question.answerIndex >= 0 &&
        question.answerIndex < 4
    );
}

function unique(items) {
    return [...new Map(items.map((q) => [q.id, q])).values()];
}

function sample(items, count, rng) {
    const pool = unique(items);
    if (pool.length < count) throw new Error('題庫不足：需要 ' + count + ' 題，只有 ' + pool.length + ' 題');
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, count);
}

export function customPool(subjects, topicIds = [], level = 'all') {
    return unique(
        subjects
            .flatMap((s) => s.topics)
            .filter((t) => !topicIds.length || topicIds.includes(t.id))
            .flatMap((t) => t.questions)
            .filter(
                (q) =>
                    eligible(q) &&
                    (level === 'all' || (level === 'unclassified' ? !q.learningLevel : q.learningLevel === level))
            )
    );
}

export function buildOfficialExam(subjects, rng = Math.random) {
    const professional = subjects.find((s) => s.id === 'indoor-wiring-c');
    const common = subjects.find((s) => s.id === 'indoor-wiring-common-116');
    if (!professional || !common) throw new Error('請先安裝完整 1,018 題題庫');
    if (customPool([professional]).length !== 618 || customPool([common]).length !== 400) {
        throw new Error('完整題庫數量不符，請重新安裝');
    }
    const selected = sample(customPool([professional]), 64, rng);
    for (const id of COMMON_TOPICS) {
        const pool = customPool([common], [id]);
        if (pool.length !== 100) throw new Error('共同科目不完整：' + id);
        selected.push(...sample(pool, 4, rng));
    }
    if (unique(selected).length !== 80) throw new Error('重複題號');
    return sample(selected, 80, rng);
}

export function buildCustomExam(subjects, config, rng = Math.random) {
    if (!Number.isInteger(config.count) || config.count < 1 || config.count > 1018)
        throw new Error('題數須為 1–1018 的整數');
    if (!Number.isInteger(config.minutes) || config.minutes < 1 || config.minutes > 180)
        throw new Error('時間須為 1–180 分鐘');
    return sample(customPool(subjects, config.topicIds, config.level), config.count, rng);
}

export function startExam(questions, minutes, now = Date.now()) {
    if (
        !questions.length ||
        unique(questions).length !== questions.length ||
        !questions.every(eligible) ||
        !Number.isInteger(minutes) ||
        minutes < 1 ||
        minutes > 180 ||
        !Number.isFinite(now)
    ) {
        throw new Error('測驗設定無效');
    }
    return {
        questions: structuredClone(questions),
        answers: {},
        flags: [],
        index: 0,
        startedAt: now,
        deadline: now + minutes * 60000,
        submittedAt: null
    };
}

export function remainingSeconds(exam, now = Date.now()) {
    return Math.max(0, Math.ceil((exam.deadline - now) / 1000));
}

export function submitExam(exam, now = Date.now()) {
    return exam.submittedAt !== null ? exam : {...exam, submittedAt: Math.min(now, exam.deadline)};
}

export function updateExam(exam, action, now = Date.now()) {
    if (exam.submittedAt !== null) return exam;
    if (now >= exam.deadline) return submitExam(exam, now);
    const q = exam.questions[exam.index];
    if (
        action.type === 'answer' &&
        Number.isInteger(action.index) &&
        action.index >= 0 &&
        action.index < q.choices.length
    ) {
        return {...exam, answers: {...exam.answers, [q.id]: action.index}};
    }
    if (action.type === 'clear') {
        const answers = {...exam.answers};
        delete answers[q.id];
        return {...exam, answers};
    }
    if (action.type === 'flag') {
        return {
            ...exam,
            flags: exam.flags.includes(q.id) ? exam.flags.filter((id) => id !== q.id) : [...exam.flags, q.id]
        };
    }
    if (
        action.type === 'goto' &&
        Number.isInteger(action.index) &&
        action.index >= 0 &&
        action.index < exam.questions.length
    ) {
        return {...exam, index: action.index};
    }
    return exam;
}

export function gradeExam(exam) {
    if (exam.submittedAt === null) throw new Error('尚未交卷');
    const rows = exam.questions.map((question) => {
        const answer = exam.answers[question.id] ?? null;
        return {
            question,
            answer,
            status: answer === null ? 'blank' : answer === question.answerIndex ? 'correct' : 'wrong'
        };
    });
    const correct = rows.filter((r) => r.status === 'correct').length;
    const wrong = rows.filter((r) => r.status === 'wrong').length;
    const total = rows.length;
    const levels = {};
    for (const row of rows) {
        const key = row.question.learningLevel ?? 'unclassified';
        levels[key] ??= {correct: 0, wrong: 0, blank: 0};
        levels[key][row.status]++;
    }
    return {
        total,
        correct,
        wrong,
        blank: total - correct - wrong,
        score: (100 * correct) / total,
        passed: correct * 100 >= total * 60,
        rows,
        levels
    };
}
