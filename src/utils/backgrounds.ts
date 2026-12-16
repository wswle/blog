export const backgroundSources = {
    phone: [720, 1080, 1215].map(width => ({
        id: `BG-phone-${width}`, width, height: Math.round(width * 16 / 9),
    })),
    tablet: [900, 1440].map(width => ({
        id: `BG-tablet-${width}`, width, height: Math.round(width * 4 / 3),
    })),
    landscape: [1280, 1920, 2560, 3840].map(width => ({
        id: `BG-${width}`, width, height: undefined,
    })),
};
