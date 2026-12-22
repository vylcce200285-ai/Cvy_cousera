import { $, boot, storage, mount, draftKey, resources, element, icon, youtubeId, urlOf, notify } from './common.js';

function problem(l) {
  if (!l.title.trim()) return 'Nhập tên bài học.';
  if (l.youtube && !youtubeId(l.youtube)) return 'Kiểm tra lại link video YouTube. Hãy dùng liên kết HTTPS của một video.';
  for (const [i,doc] of l.documents.entries()) {
    if (!doc.url && !doc.name) continue;
    if (!urlOf(doc.url)) return 'Dán link HTTPS cho tài liệu ' + (i+1) + ' hoặc xóa dòng này.';
  }
  return '';
}

boot((published,draft) => {
  const base = JSON.stringify(published);
  const serialize = data => ({
    sections:data.sections.map(s => ({...s, lessons:s.lessons.map(l => ({
      ...l,title:l.title.trim(),documents:l.documents.filter(d => d.url || d.name)
    }))}))
  });
  // Once the deployed data matches the draft, subsequent edits start from the new version.
  if (draft && JSON.stringify(serialize(draft.course)) === base) draft = null;
  const course = draft?.course || structuredClone(published);
  const original = draft?.base || base;
  const conflict = original !== base;
  let current;
  let saved = false;
  let nav;
  const lessons = course.sections.flatMap(s => s.lessons);
  const status = $('#draftState');
  const describe = () => {
    const count = lessons.filter(l => resources(l).length).length;
    status.textContent = count + '/' + lessons.length + ' bài có nội dung · ' +
      (conflict ? 'Web đã thay đổi kể từ lúc tạo bản nháp. Hãy kiểm tra trước khi đăng.' :
        saved ? 'Đã lưu nháp trên trình duyệt này' : 'Đang xem dữ liệu trên web');
  };
  function save() {
    saved = storage.write(draftKey,{course,base:original,last:current.id});
    describe();
    if (!saved) status.textContent = 'Không lưu được bản nháp trên máy. Hãy sao chép dữ liệu trước khi đóng trang.';
    return saved;
  }
  function check() {
    const message = problem(current);
    $('#error').hidden = !message;
    $('#error').textContent = message;
  }
  function edit() {
    current.title = $('#name').value;
    current.type = $('#type').value;
    current.youtube = $('#youtube').value.trim();
    current.note = $('#note').value;
    save();
    check();
    nav.refresh();
  }

  function docRow(doc, i) {
    const row = element('div','doc-row');
    const name = element('input');
    name.placeholder = 'Tên tài liệu';
    name.setAttribute('aria-label','Tên tài liệu ' + (i+1));
    name.value = doc.name;
    name.oninput = () => { doc.name = name.value.trim(); edit(); };
    const url = element('input');
    url.type = 'url';
    url.placeholder = 'https://docs.google.com/…';
    url.setAttribute('aria-label','Liên kết tài liệu ' + (i+1));
    url.value = doc.url;
    url.oninput = () => { doc.url = url.value.trim(); edit(); };
    const remove = element('button','btn subtle');
    remove.setAttribute('aria-label','Xóa tài liệu ' + (i+1));
    remove.append(icon('close'));
    remove.onclick = () => {
      if ((doc.url || doc.name) && !confirm('Xóa liên kết tài liệu này khỏi bài?')) return;
      current.documents.splice(i,1);
      showDocs();
      edit();
    };
    row.append(name,url,remove);
    return row;
  }
  function showDocs() {
    const docs = $('#docs');
    docs.replaceChildren(...current.documents.map(docRow));
    if (!current.documents.length) {
      const add = element('button','add-empty','+ Dán link Google Docs, Drive, Slides hoặc PDF');
      add.onclick = () => $('#addDoc').click();
      docs.append(add);
    }
  }
  function show({lesson,group,index},total) {
    current = lesson;
    $('#meta').textContent = 'Phần ' + (group.index+1) + '   ·   Mục ' + (index+1) + '/' + total;
    $('#name').value = lesson.title;
    $('#youtube').value = lesson.youtube;
    $('#type').value = lesson.type;
    $('#note').value = lesson.note;
    showDocs();
    check();
    history.replaceState(null,'','#' + lesson.id);
  }
  saved = !!draft;
  describe();
  nav = mount(course, {
    initial:location.hash.slice(1) || draft?.last,show,isDone:l => !!resources(l).length
  });
  for (const id of ['name','type','youtube','note']) $('#' + id).oninput = edit;
  $('#addDoc').onclick = () => {
    current.documents.push({name:'',url:''});
    showDocs();
    $('#docs .doc-row:last-child input[type="url"]').focus();
    edit();
  };
  function ready() {
    const invalid = lessons.find(problem);
    if (invalid) {
      nav.go(invalid.id);
      $('#error').scrollIntoView({block:'center'});
      notify('Kiểm tra lại mục ' + (lessons.indexOf(invalid)+1) + ' trước khi tiếp tục.');
      return false;
    }
    return true;
  }
  $('#preview').onclick = () => {
    if (!ready()) return;
    if (save()) window.open('enw.html?preview=1#' + current.id,'_blank','noopener');
    else notify('Cần cho phép lưu dữ liệu trên trình duyệt để xem thử.');
  };
  $('#reset').onclick = () => {
    if (!confirm('Bỏ mọi thay đổi chưa đăng trên trình duyệt này và tải dữ liệu từ web?')) return;
    if (storage.write(draftKey,null)) location.reload();
    else notify('Trình duyệt chưa cho phép xóa bản nháp.');
  };
  $('#publish').onclick = () => {
    if (!ready()) return;
    if (conflict && !confirm('Dữ liệu công khai đã thay đổi. Việc thay toàn bộ tệp có thể ghi đè thay đổi mới. Bạn vẫn muốn xuất bản nháp này?')) return;
    $('#export').value = JSON.stringify(serialize(course),null,2) + '\n';
    $('#export').hidden = true;
    $('#copyStatus').textContent = '';
    $('dialog').showModal();
  };
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('#export').value);
      $('#copyStatus').textContent = 'Đã sao chép. Bây giờ mở GitHub để dán và xác nhận.';
    } catch {
      $('#export').hidden = false;
      $('#export').select();
      $('#copyStatus').textContent = 'Nhấn Ctrl+C để sao chép phần đã chọn.';
    }
  };
  $('#close').onclick = () => $('dialog').close();
});
