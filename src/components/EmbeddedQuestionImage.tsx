import {useState} from 'react';
import {isEmbeddedImage} from '../utils/questionImages';

export function EmbeddedQuestionImage({src, alt}: {src: string; alt: string}) {
    const [failed, setFailed] = useState(false);
    if (failed || !isEmbeddedImage(src)) {
        return (
            <span role="alert" className="block text-red-600">
                圖片無法載入
            </span>
        );
    }
    return (
        <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            className="block max-w-full max-h-80 object-contain bg-white rounded p-1"
        />
    );
}
