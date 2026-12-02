(() => {
    const course = new URLSearchParams(location.search).get('course')?.toLowerCase();
    const status = document.getElementById('library-status');
    if (!course || !/^[a-z0-9]{2,24}$/.test(course)) {
        status.textContent = 'Hãy mở bản dịch đề bổ sung từ trang từng môn.';
        return;
    }
    document.getElementById('library-title').textContent = 'Bản dịch đề bổ sung · ' + course.toUpperCase();
    const translations = window.StudyTranslations;
    translations.readCourse(course).then(({ uploads, questions, archive }) => {
        const items = archive ? Object.entries(archive).map(([number, image]) => ({
            title: 'Câu ' + number, image, translation: questions[number]
        })).concat(uploads) : uploads;
        if (archive) document.getElementById('library-title').textContent = 'Kho bản dịch · ' + course.toUpperCase();
        status.textContent = items.length ? '' : 'Môn này chưa có bản dịch ở đây.';
        const fragment = document.createDocumentFragment();
        for (const item of items) {
            const article = document.createElement('article');
            const title = document.createElement('h2');
            const image = document.createElement('img');
            const text = document.createElement('div');
            title.textContent = item.title;
            image.src = new URL(item.image, translations.endpoint).href;
            image.alt = 'Ảnh gốc: ' + item.title;
            image.loading = 'lazy';
            text.className = 'study-translation-text';
            text.textContent = item.translation;
            article.append(title, image, text);
            fragment.append(article);
        }
        document.getElementById('library-items').append(fragment);
    }).catch(error => {
        status.textContent = error.message;
    });
})();
