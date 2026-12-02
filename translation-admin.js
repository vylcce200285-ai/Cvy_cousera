(() => {
    const endpoint = window.TRANSLATION_WORKER_URL.replace(/\/+$/, '');
    const byId = id => document.getElementById(id);
    const message = byId('admin-message');
    const courseInput = byId('upload-course');
    let accessKey = '';
    let refreshTimer;

    async function api(path, options = {}) {
        if (!endpoint) throw new Error('Bạn cần cấu hình URL Worker để dùng kho bản dịch.');
        const response = await fetch(endpoint + '/api/admin/' + path, {
            ...options,
            headers: { Authorization: 'Bearer ' + accessKey },
            signal: AbortSignal.timeout(30000)
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error || 'Không kết nối được kho bản dịch.');
        return data;
    }

    function showLibrary() {
        const course = courseInput.value.trim().toLowerCase();
        const link = byId('course-library');
        link.hidden = !/^[a-z0-9]{2,24}$/.test(course);
        if (!link.hidden) link.href = 'translation-library.html?course=' + encodeURIComponent(course);
    }

    async function refresh() {
        const key = accessKey;
        const { courseCodes, legacyCounts, counts } = await api('status');
        if (!accessKey || accessKey !== key) return;
        const choices = byId('course-list');
        choices.replaceChildren(...courseCodes.map(course => new Option(course.toUpperCase(), course)));
        const courses = new Map();
        for (const row of counts) {
            if (!courses.has(row.course)) courses.set(row.course, {});
            courses.get(row.course)[row.status] = row;
        }
        const rows = [];
        for (const course of courseCodes) {
            const progress = courses.get(course) || {};
            const row = document.createElement('tr');
            for (const value of [course.toUpperCase(), legacyCounts[course] || 0, progress.ready?.count || 0,
                progress.queued?.count || 0, progress.running?.count || 0, progress.failed?.count || 0]) {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.append(cell);
            }
            if (progress.failed) {
                const retry = document.createElement('button');
                retry.type = 'button';
                retry.className = 'study-translation-link';
                retry.textContent = 'Dịch lại';
                retry.title = progress.failed.error || '';
                retry.addEventListener('click', async () => {
                    retry.disabled = true;
                    try {
                        const result = await api('retry?course=' + encodeURIComponent(course), { method: 'POST' });
                        message.textContent = `Đã xếp lại ${result.queued} mục.`;
                        await refresh();
                    } catch (error) {
                        message.textContent = error.message;
                    } finally {
                        retry.disabled = false;
                    }
                });
                row.lastElementChild.append(' ', retry);
            }
            rows.push(row);
        }
        byId('course-status').replaceChildren(...rows);
        const error = counts.find(row => row.error);
        byId('queue-error').textContent = error ? error.course.toUpperCase() + ' — ' + error.error : '';
    }

    byId('sign-in-form').addEventListener('submit', async event => {
        event.preventDefault();
        const field = byId('admin-key');
        const button = event.submitter;
        button.disabled = true;
        accessKey = field.value.trim();
        try {
            await refresh();
            byId('sign-in').hidden = true;
            byId('workspace').hidden = false;
            field.value = '';
            message.textContent = '';
            refreshTimer = setInterval(() => refresh().catch(error => {
                message.textContent = error.message;
            }), 15000);
        } catch (error) {
            accessKey = '';
            message.textContent = error.message;
        } finally {
            button.disabled = false;
        }
    });

    courseInput.addEventListener('input', showLibrary);
    byId('upload-form').addEventListener('submit', async event => {
        event.preventDefault();
        const course = courseInput.value.trim().toLowerCase();
        const input = byId('upload-images');
        const files = [...input.files];
        const button = event.submitter;
        button.disabled = true;
        let added = 0;
        let duplicates = 0;
        const failures = [];
        try {
            for (const file of files) {
                message.textContent = 'Đang tải ' + file.name + '…';
                const params = new URLSearchParams({ course, title: file.name.replace(/\.[^.]+$/, '') });
                try {
                    const result = await api('upload?' + params, { method: 'POST', body: file });
                    if (result.added) added++;
                    else duplicates++;
                } catch (error) {
                    failures.push(file.name + ': ' + error.message);
                }
            }
            if (!failures.length) input.value = '';
            message.textContent = `Đã xếp dịch ${added} ảnh. Có sẵn ${duplicates} ảnh.` +
                (failures.length ? ' ' + failures.join(' · ') : '');
            showLibrary();
            await refresh();
        } catch (error) {
            message.textContent += ' ' + error.message;
        } finally {
            button.disabled = false;
        }
    });

    byId('sign-out').addEventListener('click', () => {
        clearInterval(refreshTimer);
        accessKey = '';
        location.reload();
    });
})();
