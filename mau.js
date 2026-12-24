// Dữ liệu mẫu cho chế độ xem thử (khi config.js chưa có link API). Bản chính thức không dùng file này.
window.MAU = (() => {
  const ma = i => 'BT' + String(i).padStart(2, '0');
  const papers = Array.from({length: 22}, (_, i) => ({id: ma(i + 1), name: 'Báo tường số ' + String(i + 1).padStart(2, '0'), unit: '', topic: '', content: '', photos: [], show: true}));
  Object.assign(papers[0], {unit: 'Đơn vị mẫu', topic: 'Xuân sum vầy (nội dung mẫu)', photos: ['mau-bao-tuong-1.webp', 'mau-bao-tuong-2.webp'],
    content: 'Tờ báo kể lại một năm làm việc của cả nhóm qua bốn góc: chuyện nghề, chuyện nhà, ảnh kỷ niệm và lời chúc đầu năm.\n\nCành mai bên trái cắt tay từ giấy thủ công, mỗi cánh hoa mang tên một thành viên. Phần giữa là các bài viết ngắn về những ngày giáp Tết ở siêu thị. Góc phải dành cho người xem dán lời chúc.\n\nChất liệu: bìa cứng, giấy mỹ thuật, hoa khô, dây len.'});
  Object.assign(papers[1], {unit: 'Đơn vị mẫu', topic: 'Tết quê (nội dung mẫu)', photos: ['mau-bao-tuong-2.webp'], content: 'Bức tranh chợ Tết ngày xưa ghép từ vải vụn, kèm sáu bài viết về món ăn ngày Tết của ba miền.'});
  const criteria = [['Nội dung', 'Bài viết đúng chủ đề, có thông điệp, câu chữ chỉn chu.'], ['Trình bày', 'Bố cục rõ ràng, màu sắc hài hòa, dễ đọc.'], ['Sáng tạo', 'Ý tưởng mới lạ, chất liệu và cách thể hiện độc đáo.']]
    .map(([name, d], i) => ({id: 'TC' + (i + 1), name, desc: d + ' (Mẫu)', show: true}));
  const D = {settings: {title: 'Hội Trại Xuân', banner: '', guide: '', open: true, percent: 55, percentChange: 50}, papers, criteria};
  const doi = {}; let phieu = Array.from({length: 40 * 22}, (_, i) => ({v: Math.floor(i / 22), k: i % 22})).filter(({v, k}) => (v * 13 + k * k * 5 + k * 3) % 41 < 34 - k * 1.1).map(({v, k}) => ({u: 'mau' + v, p: papers[k * 7 % 22].id}));
  const cfg = () => { const {percent, percentChange, ...k} = D.settings, ps = D.papers.filter(p => p.show), quota = Math.max(1, Math.round(ps.length * percent / 100)); return {...k, clientId: '', quota, maxChange: Math.floor(quota * percentChange / 100), papers: ps, criteria: D.criteria.filter(c => c.show)} };
  const qt = () => structuredClone({ok: true, config: cfg(), papers: D.papers, criteria: D.criteria, settings: D.settings, votes: phieu.length});
  return async (a, d) => {
    await new Promise(r => setTimeout(r, 200));
    const cua = () => phieu.filter(x => x.u === d.session), daVote = () => Object.fromEntries(cua().map(x => [x.p, x.t])), kem = () => ({voted: daVote(), changed: doi[d.session] || 0});
    if (a === 'boot') return {ok: true, config: structuredClone(cfg()), ...(d.session ? {user: {email: d.session, name: d.session.split('@')[0]}, ...kem()} : {})};
    if (a === 'vote') {
      const moi = d.papers.filter(p => !daVote()[p]);
      const rut = (d.remove || []).filter(p => daVote()[p]);
      if ((doi[d.session] || 0) + rut.length > cfg().maxChange && rut.length) return {ok: false, error: 'change', ...kem()};
      if (cua().length - rut.length + moi.length > cfg().quota) return {ok: false, error: 'quota', ...kem()};
      doi[d.session] = (doi[d.session] || 0) + rut.length; phieu = phieu.filter(x => x.u !== d.session || !rut.includes(x.p));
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
    if (a === 'saveSettings') { D.settings = {...d.settings}; return qt() }
    const rows = cfg().papers.map(p => ({id: p.id, name: p.name, unit: p.unit, votes: phieu.filter(x => x.p === p.id).length})).sort((x, y) => y.votes - x.votes);
    rows.forEach((r, i) => r.rank = !r.votes ? null : i && rows[i - 1].votes === r.votes ? rows[i - 1].rank : i + 1);
    return {ok: true, config: cfg(), rows, votes: phieu.length, voters: new Set(phieu.map(x => x.u)).size};
  };
})();
