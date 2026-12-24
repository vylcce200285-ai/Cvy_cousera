'use strict';
const base = './';
const contact = 'https://www.facebook.com/tau.hu.758';
const courses = [
  {
    title:'Coursera Premium', term:'all', icon:'bolt', style:'sky', flag:'HOT',
    description:'Hỗ trợ học và ôn tập các khóa học trên Coursera.',
    price:'80K', unit:'khóa', students:158,
    features:['Hướng dẫn theo từng khóa', 'Trao đổi trực tiếp khi cần hỗ trợ', 'Tặng kèm 1 tài liệu ôn FE'],
    action:'Liên hệ tư vấn', symbol:'chat', link:contact
  },
  {
    title:'SWT301 VIP', term:'3', icon:'java', style:'aqua',
    description:'Tài liệu ôn thi và đề thi thử môn Kiểm thử phần mềm.',
    price:'100K', unit:'trọn đời', students:124,
    features:['Mã nguồn được cập nhật', 'Luyện đề thi thử', 'Truy cập không giới hạn']
  },
  {
    title:'WDU203c VIP', term:'3', icon:'code', style:'blue',
    description:'Bộ câu hỏi luyện thi và bài tập phân tích môn WDU203c.',
    price:'100K', unit:'trọn đời', students:142,
    features:['Hàng trăm câu hỏi phân tích', 'Luyện đề thi thử', 'Hỗ trợ giải đáp thắc mắc']
  },
  {
    title:'SWE202c NEW', term:'3', icon:'branch', style:'blue',
    description:'Bộ câu hỏi ôn tập và tài liệu chuẩn bị cho kỳ thi cuối môn SWE202c.',
    price:'100K', unit:'trọn gói', students:89,
    features:['Ôn quiz và bài tập', 'Tài liệu mẫu tham khảo', 'Hỗ trợ đến khi qua môn']
  },
  {
    title:'OBE201c VIP', term:'3', icon:'group', style:'sky',
    description:'Luyện trắc nghiệm môn Hành vi tổ chức theo giao diện thi EOS.',
    price:'100K', unit:'trọn đời', students:115,
    features:['Ngân hàng câu hỏi theo môn', 'Tự động hiển thị đáp án', 'Giao diện mô phỏng EOS']
  },
  {
    title:'PRO192 Standard', term:'2', icon:'layers', style:'aqua',
    description:'Thư viện tài liệu nhập môn lập trình hướng đối tượng.',
    price:'FREE', students:856, free:true,
    features:['Trắc nghiệm lý thuyết', 'Mã nguồn mẫu cơ bản'],
    action:'Học miễn phí', symbol:'book', link:base+'pro192-free.html'
  },
  {
    title:'NWC204 Standard', term:'3', icon:'network', style:'aqua',
    description:'Ngân hàng câu hỏi trắc nghiệm môn Mạng máy tính.',
    price:'FREE', students:642, free:true,
    features:['Đề cương ôn tập tổng hợp', 'Nội dung cập nhật định kỳ'],
    action:'Học miễn phí', symbol:'book', link:base+'nwc204-free.html'
  },
  {
    title:'ENW FE', term:'6', icon:'exam', style:'blue',
    description:'Ôn trắc nghiệm tiếng Anh học thuật theo từng câu hỏi.',
    price:'100K', practice:true,
    features:['Luyện theo khoảng câu và lưu tiến độ', 'Thi thử EOS có đếm giờ', 'Xem đáp án và ôn lại câu sai'],
    action:'Vào ôn thi', symbol:'lock', link:'https://enw-source-fe-vy.b-o-l-6622.chatgpt.site/enw-fe.html'
  },
  {
    title:'ENW492c & ENW493c', term:'6', icon:'pen', style:'sky', flag:'MỚI',
    description:'Research Methods & Academic Writing Skills',
    price:'150.000đ', unit:'khóa',
    features:['Video và tài liệu theo từng bài', 'Ôn ngữ pháp, Reading và Writing', 'Lưu tiến độ trên trình duyệt'],
    action:'Vào học ENW', symbol:'key', link:base+'enw.html'
  }
];

const symbols = {
  exam:'<rect x="4" y="3.5" width="16" height="18" rx="2"/><path d="M9 2h6v4H9zM8 11l1.5 1.5 3-3M14.5 11H17M8 16l1.5 1.5 3-3M14.5 16H17"/>',
  crown:'<path d="m3 6 4.7 4.5L12 4l4.3 6.5L21 6l-2.3 11H5.3z" fill="currentColor" fill-opacity=".18"/><path d="M6.5 20h11"/>',
  bolt:'<path d="M14.6 1.8 4 13.4h6.9L9.5 22.2 20 10.5h-7z" fill="currentColor"/>',
  java:'<path d="M14 1c2 3-7.5 4.7-3 8.6M18.2 4.5c-9.7 3.1-2.8 5.2-5.7 7.2M8 10.6c-9.3 2.8 1.4 4.3 8.7 2.4M7.3 15.4c-4.9 2 6.3 2.2 8.4.9M8.7 18.4c-2.2 1.7 4.8 1.9 6.1 1M18.7 11.7c4.7-1.9 3.9 3.3-1 4.6M5.5 18.4C-6.5 22.9 19 23 21 19" stroke-width="1.35"/>',
  code:'<path d="m7 6-5.6 6L7 18m10-12 5.6 6-5.6 6M14.4 3l-4.8 18" stroke-width="2.35"/>',
  branch:'<circle cx="6" cy="5" r="2.7"/><circle cx="18" cy="5" r="2.7"/><circle cx="6" cy="19" r="2.7"/><path d="M6 7.7v8.6M18 7.7c0 7.7-12 1.5-12 8.6"/>',
  group:'<circle cx="9" cy="7.5" r="3.5"/><path d="M2 20v-1.8a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5V20M16 4.3a3.4 3.4 0 0 1 0 6.4M18 13.5c3.3.7 4 3.2 4 6.5"/>',
  layers:'<path d="m2 7 10 5 10-5L12 2z" fill="currentColor" fill-opacity=".3"/><path d="m2 12 10 5 10-5M2 17l10 5 10-5"/>',
  network:'<rect x="8" y="2.5" width="8" height="6" rx="1.4"/><rect x="1.5" y="15.5" width="8" height="6" rx="1.4"/><rect x="14.5" y="15.5" width="8" height="6" rx="1.4"/><path d="M12 8.5V12m-6.5 3.5V12h13v3.5"/>',
  html:'<path d="M4 3h16l-1.6 17L12 22l-6.4-2z"/><path d="M15.8 7.5H8.2l.4 4h6.8l-.5 4.8-2.9.9-2.9-.9-.2-1.4"/>',
  pen:'<path d="m2.5 21.5 3.8-12L16 6l2 2-3.5 9.7-12 3.8zM2.5 21.5 10 14"/><circle cx="11.7" cy="12.3" r="2.2"/><path d="m14 5 3-3 5 5-3 3z"/>',
  lock:'<rect width="15" height="11" x="4.5" y="10" rx="2.3"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14.5v2.2"/>',
  chat:'<path d="M21 11.5a9 9 0 0 1-9.2 9 10 10 0 0 1-4.3-1L2.7 21l1.6-4.6A9 9 0 0 1 12 2.5a9 9 0 0 1 9 9z"/><path d="M7.6 11.6h.1m4.3 0h.1m4.3 0h.1" stroke-width="2.7"/>',
  book:'<path d="M12 6c-2.4-2-6.4-2.4-10-1.6v14c3.6-.8 7.6-.4 10 1.6 2.4-2 6.4-2.4 10-1.6v-14c-3.6-.8-7.6-.4-10 1.6zm0 0v14"/>',
  key:'<path d="M11 13a6.5 6.5 0 1 1 4 4l-2 2H9v3H3v-5z"/><circle cx="17.5" cy="6.5" r="1"/>',
  check:'<circle cx="12" cy="12" r="10.8" fill="currentColor" stroke="none"/><path d="m7.9 12 2.7 2.8 5.7-6" stroke="#0c2c37" stroke-width="2.6"/>',
  star:'<path d="m12 1 3.4 7 7.6 1.1-5.5 5.4 1.3 7.5-6.8-3.5L5.2 22l1.3-7.5L1 9.1 8.6 8z" fill="currentColor" stroke="none"/>'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+symbols[name]+'</svg>';
const external = (url, cls, label) => '<a class="'+cls+'" target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+'</a>';
const badge = course => '<span class="tile '+course.style+'">'+icon(course.icon)+'</span>';
const grid = document.getElementById('catalogue');
const dialog = document.getElementById('details');
const tabs = Array.from(document.querySelectorAll('[data-term]'));
const free = document.getElementById('free');
const reset = document.getElementById('reset');

// The catalog only receives the matching page after server verification.
// Never put a course code or its verifier in the public site.
async function checkCourse(course, value) {
  const encode = new TextEncoder();
  const input = encode.encode(value.trim().toLowerCase());
  const key = await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveBits']);
  const bytes = await crypto.subtle.deriveBits({
    name:'PBKDF2', hash:'SHA-256', iterations:600000,
    salt:encode.encode('SourceFE/catalog/v1/'+course)
  },key,256);
  const proof = Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(),15000);
  try {
    const response = await fetch('https://enw-source-fe-vy.b-o-l-6622.chatgpt.site/api/catalog-access',{
      method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'strict-origin',
      headers:{'Content-Type':'text/plain;charset=UTF-8'},
      body:JSON.stringify({course,proof}),signal:controller.signal
    });
    if (response.status===403) return {invalid:true};
    if (response.status===429) return {limited:true};
    if (!response.ok) throw Error('Server unavailable');
    const result = await response.json();
    if (result.ok !== true || !/^[a-z0-9-]+\.html$/.test(result.page) ||
        !result.page.startsWith(course)) throw Error('Invalid page');
    return {page:result.page};
  } finally { clearTimeout(timer); }
}

function showDetails(course) {
  const lesson = course.title.split(' ')[0];
  const info = document.getElementById('info');
  const heading = badge(course)+'<h2 id="course-name">'+formatTitle(course.title)+'</h2>';
  if (course.free) {
    info.innerHTML = heading+'<p id="course-help">Tài liệu '+lesson+' được chia sẻ miễn phí. Bạn có thể liên hệ Lữ Chí Vỹ để nhận tài liệu trong lúc trang môn học đang được cập nhật.</p>'+
      external(contact,'action primary',icon('chat')+'Liên hệ nhận tài liệu');
    dialog.showModal();
    return;
  }

  info.innerHTML = heading+
    '<form id="unlock" autocomplete="off" method="dialog">'+
      '<p id="course-help">Nhập mã mở khóa đã được cấp cho môn '+lesson+'.</p>'+
      '<label for="course-code">Mã mở khóa</label>'+
      '<input id="course-code" type="text" placeholder="Nhập mã của bạn" maxlength="256" autocapitalize="off" autocorrect="off" spellcheck="false" aria-describedby="unlock-status" required>'+
      '<div id="unlock-status" role="status"></div>'+
      '<button type="submit" class="action primary">'+icon('lock')+'Vào học</button>'+
      external(contact,'action',icon('chat')+'Liên hệ nhận mã')+
    '</form>';
  const form = document.getElementById('unlock');
  const field = document.getElementById('course-code');
  const status = document.getElementById('unlock-status');
  const submit = form.querySelector('button');
  const label = submit.innerHTML;
  field.oninput = () => {
    field.removeAttribute('aria-invalid');
    status.textContent = '';
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if (!field.value.trim()) {
      status.textContent = 'Vui lòng nhập mã mở khóa.';
      field.focus();
      return;
    }
    submit.disabled = true;
    field.readOnly = true;
    submit.textContent = 'Đang kiểm tra…';
    try {
      const result = await checkCourse(lesson.toLowerCase(),field.value);
      if (!dialog.open || !form.isConnected) return;
      if (result.limited) {
        status.textContent = 'Bạn đã thử nhiều lần. Hãy đợi 1 phút rồi nhập lại.';
        return;
      }
      if (result.page) {
        field.value = '';
        dialog.close();
        location.assign(result.page);
        return;
      }
      field.setAttribute('aria-invalid','true');
      status.textContent = 'Mã chưa đúng. Bạn kiểm tra lại mã của môn '+lesson+' nhé.';
    } catch {
      status.textContent = 'Chưa kiểm tra được mã. Kiểm tra kết nối và thử lại hoặc liên hệ để được hỗ trợ.';
    } finally {
      submit.disabled = false;
      field.readOnly = false;
      submit.innerHTML = label;
      if (dialog.open && form.isConnected) {
        field.focus();
        field.select();
      }
    }
  };
  dialog.showModal();
  field.focus();
}
dialog.addEventListener('close',()=>{
  if (!dialog.open) document.getElementById('info').replaceChildren();
});
document.getElementById('close').onclick = () => dialog.close();
dialog.addEventListener('click', e => {
  if (e.target === dialog) {
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  }
});

function formatTitle(title) {
  const match = title.match(/^(.+) (VIP|NEW|Standard)$/);
  if (!match) return title;
  const [, code, tier] = match;
  const symbol = tier === 'VIP' ? icon('crown') : '';
  return code + ' <span class="tier '+tier.toLowerCase()+'">'+symbol+tier+'</span>';
}

function createCourse(c, i) {
  const card = document.createElement('article');
  card.className = 'course ' + c.style + (c.flag ? ' featured' : '');
  card.setAttribute('aria-labelledby','title-'+i);
  card.dataset.pattern = ['a','b','c'][i % 3];
  const tag = c.flag ? '<span class="ribbon">'+c.flag+'</span>' : '<span class="term">Kỳ '+c.term+'</span>';
  const meta = c.practice ? icon('exam')+'<span>Đã bao gồm trong khóa ENW 150K</span>' : c.students
    ? '<span class="stars">'+icon('star').repeat(5)+'</span><span><b>'+c.students+'+</b> học viên</span>'
    : icon('book')+'<span><b>51</b> bài học</span>';
  const label = icon(c.symbol || 'lock') + (c.action || 'Mở khóa học');
  const action = c.link ? external(c.link,'action'+(c.flag?' primary':''),label) : '<button type="button" class="action">'+label+'</button>';
  card.innerHTML = '<div class="card-head">'+badge(c)+tag+'</div>'+
    '<h2 id="title-'+i+'">'+formatTitle(c.title)+'</h2><p class="desc">'+c.description+'</p>'+
    '<div class="price'+(c.free?' free':'')+'">'+c.price+(c.unit ? '<span>/ '+c.unit+'</span>' : '')+'</div>'+
    '<div class="meta">'+meta+'</div><ul>'+c.features.map(x=>'<li>'+icon('check')+x+'</li>').join('')+'</ul>'+action;
  const control = card.querySelector('.action');
  control.setAttribute('aria-label',control.textContent+' · '+c.title);
  if (!c.link) {
    control.setAttribute('aria-haspopup','dialog');
    control.addEventListener('click',()=>showDetails(c));
  }
  return card;
}

const cards = courses.map(createCourse);
grid.append(...cards);
function select(term) {
  let count = 0;
  tabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.term === term)));
  free.setAttribute('aria-pressed', String(term==='free'));
  cards.forEach((card, idx) => {
    const course = courses[idx];
    const show = term === 'free' ? course.free : term === 'all' || course.term === 'all' || course.term === term;
    card.hidden = !show;
    if (show) count++;
  });
  if (term === 'all') grid.prepend(cards[0]);
  else if (term !== 'free') grid.append(cards[0]);
  grid.dataset.count = String(count);
  document.getElementById('announcement').textContent = 'Đang hiển thị '+count+' mục.';
  reset.hidden = term === 'all';
}
tabs.forEach(t=>t.addEventListener('click',()=>select(t.dataset.term)));
free.onclick=()=>select(free.getAttribute('aria-pressed')==='true'?'all':'free');
reset.onclick=()=>{ select('all'); tabs[0].focus(); };
