export type BackgroundName = "BG" | "SH";

export function backgroundSources(name: BackgroundName) {
    const landscape = [1280, 1920, 2560, name === "BG" ? 3840 : 3602];
    return {
        phone: [720, 1080, 1215].map(width => ({
            id: `${name}-phone-${width}`, width, height: Math.round(width * 16 / 9),
        })),
        tablet: [900, 1440].map(width => ({
            id: `${name}-tablet-${width}`, width, height: Math.round(width * 4 / 3),
        })),
        landscape: landscape.map(width => ({
            id: `${name}-${width}`, width, height: undefined,
        })),
    };
}
