import type {Subject} from '../../types';

const FIRST = ['00700-03', '00700-11', '00700-08'];
const SECOND = ['00700-04', '00700-15', '00700-13'];

export function indoorWiringStageTopics(subject: Subject, stage: 1 | 2 | 3): string[] {
    const topics = subject.topics.map((topic) => topic.id);
    if (stage === 1) return FIRST.filter((id) => topics.includes(id));
    if (stage === 2) return SECOND.filter((id) => topics.includes(id));
    return topics.filter((id) => id.startsWith('00700-') && !FIRST.includes(id) && !SECOND.includes(id));
}
