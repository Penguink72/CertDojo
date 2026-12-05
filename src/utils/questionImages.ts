/** Embedded raster images avoid remote dependencies and survive JSON/archive export. */
export function isEmbeddedImage(value: unknown): value is string {
    return (
        typeof value === 'string' &&
        value.length <= 8 * 1024 * 1024 &&
        /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
    );
}

export function validPromptImages(value: unknown): value is string[] {
    return Array.isArray(value) && value.length <= 16 && value.every(isEmbeddedImage);
}

export function validChoiceImages(value: unknown, count: number): value is (string | null)[] {
    return (
        Array.isArray(value) && value.length === count && value.every((item) => item === null || isEmbeddedImage(item))
    );
}
