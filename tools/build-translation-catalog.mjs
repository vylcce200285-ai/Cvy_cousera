import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = (path, encoding) => readFileSync(new URL(path, root), encoding);
const revision = content => createHash('sha256').update(content).digest('hex');

const imageCourses = {
    dbi202: [422, number => `img-dbi/dbi (${number}).png`],
    jpd113: ['source-html/jpd113-vip.html', number => `ALL-IMG/img-jpd/jpd (${number}).png`],
    nwc204: ['nwc204-free.html', number => `img-csd/csd_${String(number).padStart(3, '0')}.png`],
    pro192: ['pro192-free.html', number => `img-pro/pro (${number}).png`],
    swt301: ['swt301-vip.html', number => `img-swt/swt (${number}).png`],
    wdu203c: ['wdu203c-vip.html', number => `img-wdu/wdu (${number}).png`]
};

const textCourses = {
    swe202c: ['swe202c-pro.html', 'const rawData =', 'const quizData =',
        'parseQuestions(rawData).map(({ question, options }) => [question, ...options].join("\\n"))'],
    obe201c: ['obe201c.html', 'const rawTextData =', '// === BIẾN TOÀN CỤC ===',
        'parseRawText(rawTextData).map(({ q, options }) => [q, ...Object.entries(options).map(([key, value]) => key + ". " + value)].join("\\n"))']
};

const catalog = {};
for (const [course, [pageOrCount, imagePath]] of Object.entries(imageCourses)) {
    const total = typeof pageOrCount === 'number' ? pageOrCount :
        Number(read(pageOrCount, 'utf8').match(/const TOTAL_IMAGES = (\d+);/)?.[1]);
    if (!total) throw new Error(`No image count for ${course}`);
    catalog[course] = Array.from({ length: total }, (_, index) => {
        const image = imagePath(index + 1);
        return { image, revision: revision(read(image)) };
    });
}

for (const [course, [page, start, end, expression]] of Object.entries(textCourses)) {
    const html = read(page, 'utf8');
    const startIndex = html.indexOf(start);
    const endIndex = html.indexOf(end, startIndex);
    if (startIndex < 0 || endIndex < 0) throw new Error(`Cannot find the question parser in ${page}`);
    const questions = vm.runInNewContext(`${html.slice(startIndex, endIndex)}\n${expression}`, {}, { filename: page });
    if (!questions.length || questions.some(question => !question.trim())) throw new Error(`Invalid questions in ${page}`);
    catalog[course] = questions.map(text => ({ text, revision: revision(text) }));
}

const output = JSON.stringify(catalog, null, 2) + '\n';
writeFileSync(new URL('../translation-catalog.json', import.meta.url), output);
for (const [course, questions] of Object.entries(catalog)) console.log(`${course}: ${questions.length}`);
