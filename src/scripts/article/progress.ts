export function setupReadingProgress(article: HTMLElement) {
    const progress = document.getElementById("reading-progress")!;
    let progressFrame = 0;
    const updateProgress = () => {
        progressFrame = 0;
        const { top, height } = article.getBoundingClientRect();
        const distance = height - innerHeight;
        const ratio = distance <= 0 ? 1 : Math.min(1, Math.max(0, -top / distance));
        progress.style.transform = `scaleX(${ratio})`;
    };
    const scheduleProgress = () => {
        if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
    };
    window.addEventListener("scroll", scheduleProgress, { passive: true });
    window.addEventListener("resize", scheduleProgress);
    new ResizeObserver(scheduleProgress).observe(article);
    updateProgress();
}
