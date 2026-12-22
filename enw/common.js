export const $ = selector => document.querySelector(selector);
export const draftKey = "sourcefe-enw-draft-v2";
const onPages = location.hostname === 'vylcce200285-ai.github.io';
export const apiBase = onPages ? 'https://enw-source-fe-vy.b-o-l-6622.chatgpt.site/api/' : '/api/';
export const courseURL = (id = '') => 'https://vylcce200285-ai.github.io/Cvy_cousera/enw.html' + (id ? '#' + id : '');
export const filePattern = /^[a-f0-9-]{36}\.(pdf|docx|doc)$/;
export function attachment(file) {
  return apiBase + 'files/' + file;
}
export const storage = {
  read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  },
  write(key, data) {
    try { localStorage.setItem(key, JSON.stringify(data)); return true; } catch { return false; }
  }
};

const paths = {
  back: 'M19 12H5m7-7-7 7 7 7',
  next: 'M5 12h14m-7-7 7 7-7 7',
  play: 'M5 4v16l15-8Z',
  document: 'M6 2h8l5 5v15H5V2h1m7 0v6h6M9 12h6m-6 4h5',
  check: 'M5 12l5 5L20 6',
  link: 'M10 14a5 5 0 0 0 7.5 0l3-3a5 5 0 1 0-7-7l-2 2M14 10a5 5 0 0 0-7.5 0l-3 3a5 5 0 1 0 7 7l2-2',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  list: 'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  add: 'M12 4v16M4 12h16',
  external: 'M14 3h7v7m0-7L10 14m-1-9H4v15h15v-5',
  close: 'm5 5 14 14M5 19 19 5',
  reset: 'M3 5v6h6m-6 0a9 9 0 1 1 1 6',
  copy: 'M3 3h12v4H7v8H3ZM9 9h12v12H9Z',
  down: 'm6 9 6 6 6-6'
};

export function element(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

export function icon(key) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  const path = document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('class','icon');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d', paths[key]);
  svg.append(path);
  return svg;
}

let timer;
export function notify(message) {
  const node = $('#message');
  node.textContent = message;
  node.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => node.hidden = true, 3600);
}

export function urlOf(input) {
  try {
    const u = new URL(input);
    if (u.protocol === 'https:' && !u.username && !u.password) return u;
  } catch { /* Keep invalid links out of the player. */ }
}

export function youtubeId(input) {
  const u = urlOf(input);
  if (!u) return;
  const host = u.hostname.replace(/^(www|m|music)\./,'');
  const [,kind,part] = u.pathname.split('/');
  let id;
  if (host === 'youtu.be') id = kind;
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (kind === 'watch') id = u.searchParams.get('v');
    if (['embed','live','shorts'].includes(kind)) id = part;
  }
  return /^[\w-]{11}$/.test(id || '') ? id : undefined;
}

// Limit automatic embeds to Google editors, Drive and YouTube. All other links open on click.
export function docPreview(url) {
  const u = urlOf(url);
  if (!u) return;
  const match = u.pathname.match(/^\/(document|presentation|spreadsheets|file)\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/|$)/);
  if (!match) return;
  const [,type,id] = match;
  const host = type === 'file' ? 'drive.google.com' : 'docs.google.com';
  if (u.hostname !== host || id === 'e') return;
  const link = new URL('https://' + host + '/' + type + '/d/' + id + '/preview');
  const key = u.searchParams.get('resourcekey');
  if (key) link.searchParams.set('resourcekey', key);
  if (type === 'presentation') {
    const slide = u.searchParams.get('slide') || new URLSearchParams(u.hash.slice(1)).get('slide');
    if (slide) link.hash = new URLSearchParams({slide}).toString();
  }
  return link.href;
}

export function resources(lesson) {
  const items = [];
  const id = youtubeId(lesson.youtube);
  if (id) items.push({video:true, label:'Video', url:lesson.youtube, embed:'https://www.youtube-nocookie.com/embed/' + id});
  for (const doc of lesson.documents) {
    if (filePattern.test(doc.file || '')) {
      const url = attachment(doc.file);
      items.push({label:doc.name, url, file:doc.file, embed:doc.file.endsWith('.pdf') ? url : undefined});
      continue;
    }
    const u = urlOf(doc.url);
    if (u) items.push({label:doc.name.trim() || 'Tài liệu ' + (items.length + 1 - Number(!!id)), url:u.href, embed:docPreview(u.href)});
  }
  if (lesson.type === 'document' && id) items.push(items.shift());
  return items;
}

export function valid(data) {
  const seen = new Set();
  return Array.isArray(data?.sections) && data.sections.length > 0 && data.sections.every(s =>
    s.title && Array.isArray(s.lessons) && s.lessons.length && s.lessons.every(l => {
      if (!l.id || seen.has(l.id)) return false;
      seen.add(l.id);
      return typeof l.title === 'string' && ['document','video'].includes(l.type) &&
        typeof l.youtube === 'string' && typeof l.note === 'string' &&
        Array.isArray(l.documents) && l.documents.every(d => typeof d?.url === 'string' && typeof d.name === 'string');
    })
  );
}

export async function boot(start) {
  document.querySelectorAll('[data-icon]').forEach(el => el.replaceWith(icon(el.dataset.icon)));
  try {
    const response = await fetch(apiBase+'course', {cache:'no-store', signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw Error('HTTP ' + response.status);
    const {course, version} = await response.json();
    if (!valid(course)) throw Error('Invalid course data');
    const draft = storage.read(draftKey);
    await start(course, valid(draft?.course) ? draft : null, version);
    $('#loading').hidden = true;
    $('main').hidden = false;
  } catch (error) {
    console.error(error);
    $('#loading').textContent = 'Chưa tải được khóa học. ';
    const retry = element('a','',onPages ? 'Mở trang học ENW trực tiếp' : 'Tải lại trang');
    retry.href = onPages ? 'https://enw-source-fe-vy.b-o-l-6622.chatgpt.site/enw.html'+location.hash : location.href;
    $('#loading').append(retry);
  }
}

const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
const padded = n => String(n).padStart(2,'0');

export function mount(course, {initial, show, isDone, toggle}) {
  const groups = [];
  const entries = [];
  let current;
  const search = $('#search');
  const list = $('#sections');
  const empty = element('p','empty','Không tìm thấy bài phù hợp.');
  for (const [i,section] of course.sections.entries()) {
    const details = element('details');
    const summary = element('summary');
    const name = element('div');
    const counter = element('small');
    name.append(element('span','',section.title), counter);
    summary.append(element('b','',padded(i+1)), name, icon('down'));
    details.append(summary);
    list.append(details);
    const group = {details, section, counter, entries:[], index:i};
    groups.push(group);
    for (const lesson of section.lessons) {
      const row = element('div','item');
      const button = element('button','lesson-link');
      const title = element('span');
      const sub = element('small');
      const index = entries.length;
      const entry = {lesson, row, button, title, sub, index, group};
      group.entries.push(entry);
      entries.push(entry);
      button.onclick = () => select(entry, true);
      button.append(title,sub);
      row.append(element('span','num',padded(index+1)),button);
      if (toggle) {
        const check = element('input');
        check.type = 'checkbox';
        check.setAttribute('aria-label','Hoàn thành bài ' + (index+1));
        check.onchange = () => { toggle(lesson); refresh(entry); };
        row.append(check);
        entry.check = check;
      }
      details.append(row);
    }
  }
  list.append(empty);
  empty.hidden = true;
  $('#total').textContent = entries.length + ' bài';

  function refresh(entry = current) {
    const {lesson, sub, title, check, row, group} = entry;
    const available = !!resources(lesson).length;
    const done = isDone(lesson);
    row.classList.toggle('done',done);
    if (check) check.checked = done;
    title.textContent = lesson.title.trim() || 'Chưa đặt tên';
    sub.replaceChildren(icon(lesson.type === 'video' ? 'play' : 'document'),
      lesson.type === 'video' ? 'Video' : 'Tài liệu');
    if (available) sub.append(element('span','ready','Có nội dung'));
    group.counter.textContent = group.entries.filter(e => isDone(e.lesson)).length + '/' +
      group.entries.length + (toggle ? ' hoàn thành' : ' đã thêm nội dung');
  }

  for (const entry of entries) refresh(entry);
  function filter() {
    const q = normalize(search.value);
    let matches = 0;
    for (const group of groups) {
      let found = false;
      for (const e of group.entries) {
        const visible = !q || q === String(e.index+1) || q === padded(e.index+1) ||
          normalize(e.lesson.title + ' ' + group.section.title).includes(q);
        e.row.hidden = !visible;
        if (visible) { found = true; matches++; }
      }
      group.details.hidden = !found;
      group.details.open = q ? found : group === current.group;
    }
    empty.hidden = !!matches;
  }

  function select(entry, scroll = false) {
    if (!entry) return;
    current?.button.removeAttribute('aria-current');
    const old = current;
    current = entry;
    if (search.value) { search.value = ''; filter(); }
    if (old && old.group !== entry.group) old.group.details.open = false;
    entry.group.details.open = true;
    entry.button.setAttribute('aria-current','true');
    $('#prev').disabled = !entry.index;
    $('#next').disabled = entry.index === entries.length-1;
    $('#partTitle').textContent = entry.group.section.title;
    show(entry, entries.length);
    requestAnimationFrame(() => {
      if (scroll) $('#lesson').scrollIntoView({block:'start'});
      if (list.scrollHeight > list.clientHeight) {
        const bounds = entry.row.getBoundingClientRect();
        const box = list.getBoundingClientRect();
        if (bounds.top < box.top || bounds.bottom > box.bottom)
          list.scrollTop += bounds.top - box.top - box.height / 3;
      }
    });
  }

  search.oninput = filter;
  $('#jump').onclick = event => {
    event.preventDefault();
    $('#outline').scrollIntoView({block:'start'});
  };
  $('#prev').onclick = () => select(entries[current.index-1], true);
  $('#next').onclick = () => select(entries[current.index+1], true);
  const go = id => select(entries.find(e => e.lesson.id === id) || entries[0]);
  go(initial);
  return {go,refresh,refreshAll:()=>entries.forEach(refresh)};
}
