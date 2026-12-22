import { $, boot, storage, mount, resources, element, icon, notify } from './common.js?v=2';

const progressKey = 'sourcefe-enw-progress-v1';
const preview = new URLSearchParams(location.search).get('preview') === '1';
const viewer = $('#viewer');
const links = $('#resources');

function outside(item) {
  const a = element('a','btn',item.video ? 'Mở YouTube' : 'Mở tài liệu');
  if (item.file) {
    a.textContent = 'Tải xuống';
    a.href = item.url + '?download=1';
    a.download = item.label;
  } else a.href = item.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.append(icon('external'));
  return a;
}

function showMedia(lesson) {
  const items = resources(lesson);
  links.replaceChildren();
  viewer.replaceChildren();
  links.hidden = !items.length;
  viewer.classList.remove('paper');
  if (!items.length) {
    const box = element('div','placeholder');
    box.append(element('div','illustration'),element('h3','',lesson.type === 'video' ?
      'Video đang được cập nhật' : 'Tài liệu đang được cập nhật'),
      element('p','','Bạn có thể xem trước danh sách bài học.'));
    viewer.append(box);
    return;
  }
  const tabs = element('div','tabs');
  const buttons = items.map(item => {
    const button = element('button','btn');
    button.append(icon(item.video ? 'play' : 'document'),item.label);
    button.onclick = () => open(item);
    tabs.append(button);
    return button;
  });
  function open(item) {
    viewer.replaceChildren();
    buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(items[i] === item)));
    links.replaceChildren(tabs,outside(item));
    viewer.classList.toggle('paper',Boolean(item.file && item.embed));
    if (item.embed) {
      const frame = element('iframe');
      frame.title = lesson.title + ' · ' + item.label;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allow = 'fullscreen; picture-in-picture; encrypted-media';
      frame.allowFullscreen = true;
      frame.src = item.embed;
      viewer.append(frame);
    } else {
      const box = element('div','placeholder');
      box.append(element('div','illustration'),element('h3','',item.label));
      if (item.file) box.append(element('p','','Tải xuống để mở bằng Word.'));
      box.append(outside(item));
      viewer.append(box);
    }
  }
  open(items[0]);
}

boot((published, draft) => {
  if (preview && !draft) {
    location.replace('enw-editor.html');
    return;
  }
  const course = preview ? draft.course : published;
  const lessons = course.sections.flatMap(s => s.lessons);
  $('#previewInfo').hidden = !preview;
  $('#share').hidden = preview;
  const saved = preview ? null : storage.read(progressKey);
  const done = new Set(Array.isArray(saved?.done) ? saved.done : []);
  const exists = id => lessons.some(l => l.id === id);
  let current;

  function update() {
    const count = lessons.filter(l => done.has(l.id)).length;
    $('progress').max = lessons.length;
    $('progress').value = count;
    $('#count').textContent = count + '/' + lessons.length + ' bài hoàn thành';
    $('#percent').textContent = Math.round(count * 100 / lessons.length) + '%';
    const complete = done.has(current.id);
    $('#complete').setAttribute('aria-pressed',String(complete));
    $('#complete span').textContent = complete ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành';
    if (preview) $('#progressInfo').textContent = 'Tiến độ xem thử không được lưu.';
    else if (!storage.write(progressKey,{last:current.id,done:[...done]}))
      $('#progressInfo').textContent = 'Trình duyệt không cho lưu tiến độ. Tiến độ sẽ mất khi bạn tải lại trang.';
  }
  function toggle(l) {
    if (done.has(l.id)) done.delete(l.id);
    else done.add(l.id);
    update();
  }
  function show(entry,total) {
    const {lesson,index,group} = entry;
    current = lesson;
    $('#part').textContent = 'Phần ' + (group.index+1);
    $('#lessonTitle').textContent = lesson.title;
    $('#meta').textContent = 'Mục ' + (index+1) + '/' + total + '   ·   ' +
      (lesson.type === 'video' ? 'Video' : 'Tài liệu');
    $('#note').textContent = lesson.note;
    $('#note').hidden = !lesson.note.trim();
    document.title = lesson.title + ' · ENW · Source FE';
    history.replaceState(null,'','#' + lesson.id);
    showMedia(lesson);
    update();
  }

  const hash = location.hash.slice(1);
  const initial = exists(hash) ? hash : exists(saved?.last) ? saved.last :
    lessons.find(l => resources(l).length)?.id;
  const nav = mount(course,{initial,show,toggle,isDone:l => done.has(l.id)});
  addEventListener('hashchange',() => nav.go(location.hash.slice(1)));
  $('#complete').onclick = () => { toggle(current); nav.refresh(); };
  $('#share').onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      notify('Đã sao chép liên kết bài học');
    } catch { window.prompt('Sao chép liên kết này',location.href); }
  };
});
