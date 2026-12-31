// Dữ liệu mẫu cho chế độ xem thử (khi config.js chưa có link API). Bản chính thức không dùng file này.
window.MAU = (() => {
  const ma = i => 'BT' + String(i).padStart(2, '0');
  const papers = Array.from({length: 22}, (_, i) => ({id: ma(i + 1), name: 'Báo tường số ' + String(i + 1).padStart(2, '0'), unit: '', topic: '', content: '', photos: [], show: true}));
  Object.assign(papers[0], {unit: 'Đơn vị mẫu', topic: 'Xuân sum vầy (nội dung mẫu)', photos: ['mau-bao-tuong-1.webp', 'mau-bao-tuong-2.webp'],
    content: 'Tờ báo kể lại một năm làm việc của cả nhóm qua bốn góc: chuyện nghề, chuyện nhà, ảnh kỷ niệm và lời chúc đầu năm.\n\nCành mai bên trái cắt tay từ giấy thủ công, mỗi cánh hoa mang tên một thành viên. Phần giữa là các bài viết ngắn về những ngày giáp Tết ở siêu thị. Góc phải dành cho người xem dán lời chúc.\n\nChất liệu: bìa cứng, giấy mỹ thuật, hoa khô, dây len.'});
  Object.assign(papers[1], {unit: 'Đơn vị mẫu', topic: 'Tết quê (nội dung mẫu)', photos: ['mau-bao-tuong-2.webp'], content: 'Bức tranh chợ Tết ngày xưa ghép từ vải vụn, kèm sáu bài viết về món ăn ngày Tết của ba miền.'});
  const criteria = [['Nội dung', 'Bài viết đúng chủ đề, có thông điệp, câu chữ chỉn chu.'], ['Trình bày', 'Bố cục rõ ràng, màu sắc hài hòa, dễ đọc.'], ['Sáng tạo', 'Ý tưởng mới lạ, chất liệu và cách thể hiện độc đáo.']]
    .map(([name, d], i) => ({id: 'TC' + (i + 1), name, desc: d + ' (Mẫu)', show: true}));
  let nv = [['1001', 'Nguyễn Văn Mẫu'], ['1002', 'Trần Thị Mẫu'], ['1003', 'Lê Văn Mẫu']]; const chuan = m => String(m ?? '').replace(/[\s|]+/g, '').toUpperCase(), nguoi = m => { const r = nv.find(x => x[0] === chuan(m)); return r && {ma: r[0], name: r[1]} };
  const D = {settings: {title: 'Hội Trại Xuân 2027', banner: '', guide: '', open: true, percent: 55}, papers, criteria};
  let phieu = Array.from({length: 40 * 22}, (_, i) => ({v: Math.floor(i / 22), k: i % 22})).filter(({v, k}) => (v * 13 + k * k * 5 + k * 3) % 41 < 34 - k * 1.1).map(({v, k}) => ({u: 'mau' + v, p: papers[k * 7 % 22].id}));
  const cfg = () => { const {percent, ...k} = D.settings, ps = D.papers.filter(p => p.show), quota = Math.max(1, Math.round(ps.length * percent / 100)); return {...k, quota, papers: ps, criteria: D.criteria.filter(c => c.show)} };
  const qt = () => structuredClone({ok: true, config: cfg(), papers: D.papers, criteria: D.criteria, settings: D.settings, votes: phieu.length, staff: nv.length});
  return async (a, d) => {
    await new Promise(r => setTimeout(r, 200));
    const cua = () => phieu.filter(x => x.u === d.session), daVote = () => Object.fromEntries(cua().map(x => [x.p, x.t])), kem = () => ({voted: daVote()});
    if (a === 'boot') return {ok: true, config: structuredClone(cfg()), ...(nguoi(d.session) ? {user: nguoi(d.session), ...kem()} : {})};
    if (a === 'login') { const u = nguoi(d.ma); d.session = u?.ma; return u ? {ok: true, session: u.ma, user: u, ...kem()} : {ok: false, error: nv.length ? 'nv' : 'nolist'} }
    if (a === 'staff') return {ok: true, list: structuredClone(nv)};
    if (a === 'saveStaff') { if (d.mode === 'thay') nv = []; let n = 0; for (const [m, t] of d.rows) { const c = chuan(m), r = nv.find(x => x[0] === c); if (!c) continue; if (r) r[1] = t || r[1]; else { nv.push([c, t]); n++ } } return {...qt(), note: n ? `Đã thêm ${n} người` : 'Đã cập nhật'} }
    if (a === 'editStaff') { const c = chuan(d.ma), r = nv.find(x => x[0] === d.code); if (nv.some(x => x !== r && x[0] === c)) return {ok: false, error: 'nvtrung'}; r[0] = c; r[1] = d.name.trim(); return {...qt(), note: 'Đã sửa ' + r[1]} }
    if (a === 'setPin') return {...qt(), note: 'Đã đổi mã quản trị'};
    if (a === 'deleteStaff') { nv = nv.filter(r => !d.codes.includes(r[0])); return {...qt(), note: `Đã xóa ${d.codes.length} người`} }
    if (a === 'vote') {
      if (!D.settings.open) return {ok: false, error: 'closed'};
      const moi = d.papers.filter(p => !daVote()[p]);
      const rut = (d.remove || []).filter(p => daVote()[p]);
      if (cua().length - rut.length + moi.length > cfg().quota) return {ok: false, error: 'quota', ...kem()};
      phieu = phieu.filter(x => x.u !== d.session || !rut.includes(x.p));
      phieu.push(...moi.map(p => ({u: d.session, p, t: Date.now()}))); return {ok: true, ...kem()};
    }
    if (a === 'admin') return qt();
    if (a === 'upload') return {ok: true, id: d.data};
    if (a === 'savePaper') { const p = structuredClone(d.paper), i = D.papers.findIndex(x => x.id === p.id); if (i < 0) D.papers.push({...p, id: ma(D.papers.length + 1)}); else D.papers[i] = p; return qt() }
    if (a === 'deletePaper') { const p = D.papers.find(x => x.id === d.id); if (phieu.some(x => x.p === d.id)) { p.show = false; return {...qt(), note: 'Tờ này đã có lượt vote nên chỉ được ẩn'} } D.papers = D.papers.filter(x => x !== p); return qt() }
    if (a === 'setCount') {
      const n = Number(d.count), hien = D.papers.filter(p => p.show);
      if (n > hien.length) {
        D.papers.filter(p => !p.show).slice(0, n - hien.length).forEach(p => p.show = true);
        while (D.papers.filter(p => p.show).length < n) { const so = Math.max(0, ...D.papers.map(p => Number(p.id.slice(2)))) + 1; D.papers.push({id: ma(so), name: 'Báo tường số ' + String(so).padStart(2, '0'), unit: '', topic: '', content: '', photos: [], show: true}) }
        return qt();
      }
      let an = 0; for (const p of hien.slice(n)) if (phieu.some(x => x.p === p.id) || p.content || p.photos.length || p.unit || p.topic) { p.show = false; an++ } else D.papers = D.papers.filter(x => x !== p);
      return {...qt(), ...(an ? {note: `Đã ẩn ${an} tờ vì đã có nội dung hoặc lượt vote`} : {})};
    }
    if (a === 'saveCriteria') { let n = D.criteria.length; D.criteria = structuredClone(d.criteria).map(c => ({...c, id: c.id || 'TC' + (++n)})); return qt() }
    if (a === 'saveSettings') { D.settings = {...d.settings, open: D.settings.open}; return qt() }
    if (a === 'setOpen') { D.settings.open = d.open; return qt() }
    const rows = cfg().papers.map(p => ({id: p.id, name: p.name, unit: p.unit, votes: phieu.filter(x => x.p === p.id).length})).sort((x, y) => y.votes - x.votes);
    rows.forEach((r, i) => r.rank = !r.votes ? null : i && rows[i - 1].votes === r.votes ? rows[i - 1].rank : i + 1);
    return {ok: true, config: cfg(), rows, votes: phieu.length, voters: new Set(phieu.map(x => x.u)).size};
  };
})();
