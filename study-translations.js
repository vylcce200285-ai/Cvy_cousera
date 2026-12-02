(() => {
    const endpoint = (window.TRANSLATION_WORKER_URL || '').replace(/\/+$/, '');
    const cache = new Map();
    const renders = new WeakMap();
    let viewer;

    function readCourse(course) {
        if (!endpoint) return Promise.reject(new Error('Kho bản dịch chưa được kết nối.'));
        const saved = cache.get(course);
        if (saved && saved.validUntil > Date.now()) return saved.response;
        const entry = {
            validUntil: Date.now() + 30000,
            response: fetch(endpoint + '/api/read/' + encodeURIComponent(course), { signal: AbortSignal.timeout(10000) })
                .then(response => {
                    if (!response.ok) throw new Error('Không tải được bản dịch. Hãy thử lại sau.');
                    return response.json();
                })
                .catch(error => {
                    if (cache.get(course) === entry) cache.delete(course);
                    throw error;
                })
        };
        cache.set(course, entry);
        return entry.response;
    }

    function savedWduTranslation(number) {
        try {
            const key = 'wdu203c_ai_translations_v1';
            const saved = localStorage.getItem(key + ':' + number) ||
                JSON.parse(localStorage.getItem(key))?.[number];
            return typeof saved === 'string' ? saved : '';
        } catch {
            return '';
        }
    }

    async function readWduGitHubTranslation(number) {
        try {
            const config = JSON.parse(localStorage.getItem('wdu203c_ai_config_v1'));
            if (!config?.endpoint || !config.accessKey) return '';
            const url = new URL(config.endpoint);
            if (url.protocol !== 'https:') return '';

            // Older Workers also check the shared cache before validating the image.
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-App-Access': config.accessKey },
                body: JSON.stringify({ questionNumber: number, cacheOnly: true }),
                signal: AbortSignal.timeout(5000)
            });
            if (!response.ok) return '';
            const data = await response.json();
            return data.source === 'github-cache' && typeof data.translation === 'string'
                ? data.translation.trim()
                : '';
        } catch {
            return '';
        }
    }

    async function renderInto(container, course, number) {
        const token = {};
        renders.set(container, token);
        if (!number) {
            container.textContent = '';
            return;
        }
        const isWdu = course === 'wdu203c';
        const local = isWdu ? savedWduTranslation(number) : '';
        container.textContent = local || 'Đang tải bản dịch…';
        let shared = '';
        let message = 'Câu này chưa có bản dịch.';
        try {
            const data = await readCourse(course);
            shared = data.questions[number] || '';
        } catch (error) {
            message = endpoint ? 'Không tải được bản dịch. Hãy thử lại sau.' : error.message;
        }
        if (renders.get(container) !== token) return;
        if (shared || local || !isWdu) {
            container.textContent = shared || local || message;
            return;
        }

        const github = await readWduGitHubTranslation(number);
        if (renders.get(container) === token) {
            container.textContent = github ? github + '\n\n✓ Bản dịch được lấy từ kho chung GitHub.' : message;
        }
    }

    function showQuestion(course, number) {
        if (!number) return;
        if (!viewer) {
            viewer = document.createElement('dialog');
            viewer.className = 'study-translation-dialog';
            viewer.innerHTML = '<form method="dialog"><button class="study-translation-link">Đóng</button></form><h2></h2><div class="study-translation-text" aria-live="polite"></div>';
            viewer.addEventListener('keydown', event => event.stopPropagation());
            document.body.append(viewer);
        }
        viewer.querySelector('h2').textContent = 'Bản dịch câu ' + number;
        renderInto(viewer.querySelector('.study-translation-text'), course, number);
        if (!viewer.open) viewer.showModal();
    }

    document.addEventListener('DOMContentLoaded', () => {
        const course = document.body.dataset.translationCourse;
        if (!course) return;
        if (endpoint) readCourse(course).catch(() => {});
        document.addEventListener('click', event => {
            const button = event.target.closest('[data-translation-question]');
            if (button) showQuestion(course, Number(button.dataset.translationQuestion));
        });
    });

    window.StudyTranslations = { endpoint, readCourse, renderInto };
})();
