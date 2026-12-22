(() => {
    'use strict';

    // These client-side checks preserve the current UI flow. Access control
    // for private material would have to be enforced on the server.
    const items = [
        {
            id: 'swt', name: 'SWT301', label: 'Kiểm thử phần mềm', term: '3', type: 'vip',
            keywords: 'Software Testing', count: '124+', price: 100000, unit: 'trọn đời',
            features: ['Mã nguồn cập nhật', 'Hệ thống thi thử', 'Không giới hạn lượt truy cập'],
            link: 'swt301-vip.html', digest: '6d8b4fc781f17fa825ba111c57592c627f441ab64631a506563e8cb7de910219'
        },
        {
            id: 'wdu', name: 'WDU203c', label: 'Thiết kế giao diện web', term: '3', type: 'vip',
            keywords: 'Web Design UI UX', count: '142+', price: 100000, unit: 'trọn đời',
            features: ['Câu hỏi kèm phân tích', 'Hệ thống thi thử', 'Hỗ trợ giải đáp thắc mắc'],
            link: 'wdu203c-vip.html', digest: '31e55e9e51c549672b482bd3e6ae65ce98fc9fceca114e31b62ecd92c60bbd67'
        },
        {
            id: 'swe', name: 'SWE202c', label: 'Kỹ thuật phần mềm', term: '3', type: 'vip',
            keywords: 'Software Engineering', count: '89+', price: 100000, unit: 'trọn gói',
            features: ['Bộ câu hỏi ôn thi FE', 'Quiz và bài tập', 'Tài liệu mẫu'],
            link: 'swe202c-pro.html', digest: '172c1065cbf7e504e1534a0e4915e8b56136fdf111a869e725dd422b69a1fa80'
        },
        {
            id: 'obe', name: 'OBE201c', label: 'Hành vi tổ chức', term: '3', type: 'vip',
            keywords: 'Organizational Behavior', count: '115+', price: 100000, unit: 'trọn đời',
            features: ['Ngân hàng câu hỏi trắc nghiệm', 'Xem đáp án tự động', 'Giao diện thi thử EOS'],
            link: 'obe201c.html', digest: 'd5b635b0e1b194e14afa290161a1ea604a5b32004f0b3557cd311ec53eab3e96'
        },
        {
            id: 'pro', name: 'PRO192', label: 'Lập trình hướng đối tượng', term: '2', type: 'free',
            keywords: 'Java OOP Object Oriented Programming', count: '856+', price: 0, link: 'pro192-free.html'
        },
        {
            id: 'nwc', name: 'NWC204', label: 'Mạng máy tính', term: '3', type: 'free',
            keywords: 'Computer Networking', count: '642+', price: 0, link: 'nwc204-free.html'
        },
        {
            id: 'wed', name: 'WED201c', label: 'Thiết kế web cơ bản', term: '3', type: 'free',
            keywords: 'HTML CSS Web Design', count: '912+', price: 0, link: 'wed201c-free.html'
        },
        {
            id: 'service', name: 'Coursera Premium', label: 'Dịch vụ Coursera', term: 'all', type: 'service',
            keywords: 'chứng chỉ', count: '158+', price: 80000, unit: 'khóa',
            link: 'qr.html?amount=80000'
        }
    ];

    const $ = selector => document.querySelector(selector);
    const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
    const read = key => {
        try { return localStorage.getItem('source-fe.' + key); } catch { return null; }
    };
    function write(key, value) {
        try { localStorage.setItem('source-fe.' + key, value); return true; } catch { return false; }
    }
    const saved = new Set((read('saved') || '').split(',').filter(id => items.some(item => item.id === id)));
    const catalog = $('#catalog');
    const query = $('#query');
    const kind = $('#kind');
    const dialog = $('dialog');
    const input = $('#access-code');
    const form = $('#access');
    const forward = $('#continue');
    let term = 'all';
    let savedOnly = false;
    let current = null;
    let timer;

    function notify(text) {
        clearTimeout(timer);
        $('#toast').textContent = text;
        timer = setTimeout(() => $('#toast').textContent = '', 2400);
    }
    function price(item) {
        return item.price ? item.price.toLocaleString('vi-VN') + 'đ' : 'Miễn phí';
    }
    function card(item) {
        const node = document.createElement('article');
        const { id, name, type, label, count } = item;
        const free = type === 'free';
        const badge = { free: 'Miễn phí', vip: icon('crown') + 'VIP', service: 'Dịch vụ' };
        const action = { free: 'Vào học ' + icon('arrow'), vip: icon('lock') + 'Mở khóa', service: 'Chi tiết ' + icon('arrow') };
        node.className = 'card ' + type;
        node.dataset.id = id;
        node.innerHTML = `
            <div class="cover">
                <img src="assets/home/${id}.webp" width="610" height="424" alt="">
                <span class="badge">${badge[type]}</span>
            </div>
            <button class="save square">${icon('bookmark')}</button>
            <div class="description">
                <h2>${name}</h2>
                <p>${label}</p>
                <div class="meta">
                    <span>${icon('layers')}${item.term === 'all' ? 'Mọi kỳ' : 'Kỳ ' + item.term}</span>
                    <span>${icon('users')}${count} học viên</span>
                </div>
            </div>
            <div class="purchase">
                <strong>${price(item)}</strong>
                ${free ? `<a class="open" href="${item.link}" aria-label="Vào học ${name}">${action[type]}</a>` :
                    `<button class="open" aria-haspopup="dialog" aria-label="${type === 'vip' ? 'Mở khóa' : 'Chi tiết'} ${name}">${action[type]}</button>`}
            </div>`;
        const save = node.querySelector('.save');
        save.setAttribute('aria-label', 'Lưu ' + name);
        save.addEventListener('click', () => {
            const remove = saved.has(id);
            if (remove) saved.delete(id);
            else saved.add(id);
            const persisted = write('saved', [...saved].join(','));
            notify((remove ? 'Đã bỏ lưu ' : 'Đã lưu ') + name + (persisted ? '' : ' trong phiên này'));
            filter();
            if (node.hidden) (catalog.querySelector('article:not([hidden]) .save') || $('#saved')).focus();
        });
        if (!free) node.querySelector('.open').addEventListener('click', () => openDialog(item));
        return node;
    }
    const nodes = items.map(card);
    catalog.append(...nodes);

    const normalize = str => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
    function filter() {
        const text = normalize(query.value);
        let matches = 0;
        items.forEach((item, index) => {
            const node = nodes[index];
            const isSaved = saved.has(item.id);
            node.querySelector('.save').setAttribute('aria-pressed', isSaved);
            node.querySelector('.save').title = isSaved ? 'Bỏ lưu' : 'Lưu lại';
            node.hidden = (savedOnly && !isSaved) ||
                (term !== 'all' && item.term !== 'all' && item.term !== term) ||
                (kind.value !== 'all' && kind.value !== item.type) ||
                !normalize([item.name, item.label, item.keywords].join(' ')).includes(text);
            if (!node.hidden) matches++;
        });
        $('#all').setAttribute('aria-pressed', !savedOnly);
        $('#saved').setAttribute('aria-pressed', savedOnly);
        $('#saved').title = savedOnly ? 'Quay lại tất cả tài liệu' : 'Xem mục đã lưu';
        $('#counter').hidden = !saved.size;
        $('#counter').textContent = saved.size;
        $('#clear').hidden = !query.value;
        $('kbd').hidden = !!query.value;
        $('#selectedType').textContent = kind.value === 'all' ? 'Bộ lọc' : kind.selectedOptions[0].text;
        $('.type').classList.toggle('active', kind.value !== 'all');
        document.querySelectorAll('[data-sem]').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.sem === term));
        $('#results').textContent = matches + ' kết quả';
        $('#empty').hidden = matches > 0;
        if (!matches) {
            const noneSaved = savedOnly && !saved.size;
            $('#empty h2').textContent = noneSaved ? 'Chưa có mục nào được lưu' : 'Không tìm thấy kết quả';
            $('#empty p').textContent = noneSaved ? 'Nhấn biểu tượng đánh dấu trên thẻ để lưu vào trình duyệt này.' : 'Thử một mã môn khác hoặc bỏ bớt bộ lọc.';
        }
    }
    function switchSection(onlySaved) {
        savedOnly = onlySaved;
        query.value = '';
        kind.value = term = 'all';
        filter();
    }
    $('#all').onclick = () => switchSection(false);
    $('#saved').onclick = () => switchSection(!savedOnly);
    $('#empty button').onclick = () => { switchSection(false); query.focus(); };
    $('#semesters').onclick = event => {
        const btn = event.target.closest('[data-sem]');
        if (btn) { term = btn.dataset.sem; filter(); }
    };
    kind.onchange = filter;
    query.oninput = filter;
    $('#clear').onclick = () => { query.value = ''; filter(); query.focus(); };
    document.addEventListener('keydown', event => {
        if (event.key === '/' && !event.ctrlKey && !event.altKey && !event.metaKey &&
                !dialog.open && !event.target.matches('input,select,textarea,[contenteditable]')) {
            event.preventDefault();
            query.focus();
        }
    });
    function changeLayout(layout) {
        catalog.classList.toggle('list', layout === 'list');
        document.querySelectorAll('[data-view]').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.view === layout));
    }
    $('#layout').onclick = event => {
        const btn = event.target.closest('[data-view]');
        if (!btn) return;
        changeLayout(btn.dataset.view);
        write('layout', btn.dataset.view);
        if (!btn.getClientRects().length) $('#layout [aria-pressed=false]').focus();
    };
    function changeTheme(dark) {
        document.documentElement.dataset.theme = dark ? 'dark' : 'light';
        const btn = $('#theme');
        btn.innerHTML = icon(dark ? 'sun' : 'moon');
        btn.title = dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
        btn.setAttribute('aria-label', btn.title);
    }
    $('#theme').onclick = () => {
        changeTheme(document.documentElement.dataset.theme !== 'dark');
        write('theme', document.documentElement.dataset.theme);
    };

    function openDialog(item) {
        current = item;
        const vip = item.type === 'vip';
        const info = vip ? '<ul>' + item.features.map(f => `<li>${icon('check')}${f}</li>`).join('') + '</ul>' :
            '<p>Kiểm tra số tiền và người nhận trên trang mã QR trước khi thanh toán. Bạn không cần cung cấp mật khẩu Coursera.</p>';
        $('#detail').innerHTML = `
            <img src="assets/home/${item.id}.webp" width="108" height="75" alt="">
            <h2 id="dialog-title">${item.name}</h2>
            <p>${item.label}</p>
            <strong>${price(item)} / ${item.unit}</strong>${info}`;
        form.hidden = !vip;
        forward.hidden = vip;
        if (!vip) {
            forward.href = item.link;
            forward.innerHTML = 'Xem mã QR ' + icon('arrow');
        }
        dialog.showModal();
        (vip ? input : forward).focus();
    }
    $('#dismiss').onclick = () => dialog.close();
    dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
        current = null;
        form.reset();
        $('#error').textContent = '';
        input.removeAttribute('aria-invalid');
    });
    input.oninput = () => { $('#error').textContent = ''; input.removeAttribute('aria-invalid'); };
    form.onsubmit = async event => {
        event.preventDefault();
        const item = current;
        if (!item || item.type !== 'vip') return;
        const value = input.value.trim().toLowerCase();
        if (value && !crypto.subtle) {
            $('#error').textContent = 'Vui lòng mở trang bằng HTTPS để kiểm tra mã.';
            return;
        }
        if (value) {
            const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
            const digest = Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('');
            if (current !== item || !dialog.open) return;
            if (digest === item.digest) {
                location.assign(item.link);
                return;
            }
        }
        $('#error').textContent = value ? 'Mã chưa đúng. Vui lòng thử lại.' : 'Vui lòng nhập mã mở khóa.';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        input.select();
    };

    changeLayout(read('layout') === 'list' ? 'list' : 'grid');
    changeTheme(document.documentElement.dataset.theme === 'dark');
    filter();
})();
