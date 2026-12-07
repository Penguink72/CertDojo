import {useResolvedMediaUrl} from '../utils/useResolvedMediaUrl';

export function QuestionMedia({media}: {media: string}) {
    const {resolvedUrl, isVideo, loading, error} = useResolvedMediaUrl(media);

    if (loading) {
        return (
            <div className="mb-4 flex items-center justify-center h-32 bg-slate-100 dark:bg-slate-700 rounded-lg">
                <span className="text-slate-500 dark:text-slate-400 text-sm">Loading media...</span>
            </div>
        );
    }
    if (error || !resolvedUrl) {
        return (
            <div className="mb-4 flex items-center justify-center h-24 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                <span className="text-red-500 dark:text-red-400 text-sm">Failed to load media</span>
            </div>
        );
    }
    if (isVideo) {
        return (
            <video
                src={resolvedUrl}
                controls
                className="mb-4 max-w-full max-h-80 rounded-lg border border-slate-200 dark:border-slate-700 mx-auto"
                title="Question video"
            />
        );
    }
    return (
        <img
            src={resolvedUrl}
            alt="Question illustration"
            className="mb-4 max-w-full max-h-64 rounded-lg border border-slate-200 dark:border-slate-700 object-contain mx-auto"
        />
    );
}
