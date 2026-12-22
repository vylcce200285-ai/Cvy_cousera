// Keep the existing editor URL. Drafts from the previous editor stay on their original device.
const openEditor = document.getElementById('open');
const url = new URL('https://enw-source-fe-vy.b-o-l-6622.chatgpt.site/enw-editor.html');
if (/^#enw-\d{2}$/.test(location.hash)) url.hash = location.hash;
let old;
try { old = JSON.parse(localStorage.getItem('sourcefe-enw-draft-v1')); } catch {}
if (!openEditor || !old?.course?.sections || JSON.stringify(old.course) === old.base) {
  location.replace(url.href);
} else {
  openEditor.href = url.href;
  document.querySelector('#info').textContent = 'Trình duyệt này còn bản nháp từ trang soạn cũ. Bạn có thể lưu một bản về máy để đối chiếu. Các thay đổi chưa đăng chưa chuyển sang trang mới.';
  const backup = document.querySelector('#backup');
  backup.hidden = false;
  backup.onclick = () => {
    const link = document.createElement('a');
    link.download = 'ENW-ban-nhap.json';
    link.href = URL.createObjectURL(new Blob([JSON.stringify(old.course,null,2)], {type:'application/json'}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
}
