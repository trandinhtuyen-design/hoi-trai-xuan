// Dữ liệu mẫu cho chế độ xem thử (khi config.js chưa có link API). Bản chính thức không dùng file này.
window.MAU = (() => {
  const ma = i => 'BT' + String(i).padStart(2, '0');
  const papers = Array.from({length: 22}, (_, i) => ({id: ma(i + 1), name: 'Báo tường số ' + String(i + 1).padStart(2, '0'), unit: '', topic: '', content: '', photos: [], show: true}));
  Object.assign(papers[0], {unit: 'Đơn vị mẫu', topic: 'Xuân sum vầy (nội dung mẫu)', photos: ['mau-bao-tuong-1.webp', 'mau-bao-tuong-2.webp'],
    content: 'Tờ báo kể lại một năm làm việc của cả nhóm qua bốn góc: chuyện nghề, chuyện nhà, ảnh kỷ niệm và lời chúc đầu năm.\n\nCành mai bên trái cắt tay từ giấy thủ công, mỗi cánh hoa mang tên một thành viên. Phần giữa là các bài viết ngắn về những ngày giáp Tết ở siêu thị. Góc phải dành cho người xem dán lời chúc.\n\nChất liệu: bìa cứng, giấy mỹ thuật, hoa khô, dây len.'});
  Object.assign(papers[1], {unit: 'Đơn vị mẫu', topic: 'Tết quê (nội dung mẫu)', photos: ['mau-bao-tuong-2.webp'], content: 'Bức tranh chợ Tết ngày xưa ghép từ vải vụn, kèm sáu bài viết về món ăn ngày Tết của ba miền.'});
  const criteria = [['Nội dung', 'Bài viết đúng chủ đề, có thông điệp, câu chữ chỉn chu.'], ['Trình bày', 'Bố cục rõ ràng, màu sắc hài hòa, dễ đọc.'], ['Sáng tạo', 'Ý tưởng mới lạ, chất liệu và cách thể hiện độc đáo.']]
    .map(([name, d], i) => ({id: 'HM' + (i + 1), name, desc: d + ' (Mô tả mẫu)', max: 10, weight: 1, show: true}));
  const D = {settings: {title: 'Hội Trại Xuân', banner: '', guide: '', open: true}, papers, criteria}, phieu = [];
  for (let v = 0; v < 24; v++) for (let p = 0; p < 22; p++) if ((v * 7 + p * 5) % 3) {
    const s = {}; criteria.forEach((c, k) => s[c.id] = 6 + (v * 3 + p * 7 + k * (p + 2) + (p * p) % 4) % 5); phieu.push({u: 'mau' + v, p: papers[p].id, s});
  }
  const cfg = () => ({...D.settings, clientId: '', papers: D.papers.filter(p => p.show), criteria: D.criteria.filter(c => c.show)});
  const tong = s => D.criteria.filter(c => c.show).reduce((a, c) => a + (s[c.id] || 0) * c.weight, 0), toida = () => cfg().criteria.reduce((a, c) => a + c.max * c.weight, 0);
  const tb = l => l.length ? l.reduce((x, y) => x + y, 0) / l.length : null, qt = () => structuredClone({ok: true, config: cfg(), papers: D.papers, criteria: D.criteria, settings: D.settings, votes: phieu.length});
  return async (a, d) => {
    await new Promise(r => setTimeout(r, 200));
    const daCham = () => Object.fromEntries(phieu.filter(x => x.u === d.session).map(x => [x.p, {total: tong(x.s), max: toida(), time: x.t}]));
    if (a === 'boot') return {ok: true, config: structuredClone(cfg()), ...(d.session ? {user: {email: d.session, name: d.session.split('@')[0]}, voted: daCham()} : {})};
    if (a === 'vote') { if (daCham()[d.paper]) return {ok: false, error: 'voted', voted: daCham()}; phieu.push({u: d.session, p: d.paper, s: d.scores, t: Date.now()}); return {ok: true, voted: daCham()} }
    if (a === 'admin') return qt();
    if (a === 'upload') return {ok: true, id: d.data};
    if (a === 'savePaper') { const p = structuredClone(d.paper), i = D.papers.findIndex(x => x.id === p.id); if (i < 0) D.papers.push({...p, id: ma(D.papers.length + 1)}); else D.papers[i] = p; return qt() }
    if (a === 'deletePaper') { const p = D.papers.find(x => x.id === d.id); if (phieu.some(x => x.p === d.id)) { p.show = false; return {...qt(), note: 'Tờ này đã có phiếu chấm nên chỉ được ẩn'} } D.papers = D.papers.filter(x => x !== p); return qt() }
    if (a === 'setCount') {
      const n = Number(d.count), hien = D.papers.filter(p => p.show);
      if (n > hien.length) {
        D.papers.filter(p => !p.show).slice(0, n - hien.length).forEach(p => p.show = true);
        while (D.papers.filter(p => p.show).length < n) { const so = Math.max(0, ...D.papers.map(p => Number(p.id.slice(2)))) + 1; D.papers.push({id: ma(so), name: 'Báo tường số ' + String(so).padStart(2, '0'), unit: '', topic: '', content: '', photos: [], show: true}) }
        return qt();
      }
      let an = 0; for (const p of hien.slice(n)) if (phieu.some(x => x.p === p.id) || p.content || p.photos.length || p.unit || p.topic) { p.show = false; an++ } else D.papers = D.papers.filter(x => x !== p);
      return {...qt(), ...(an ? {note: `Đã ẩn ${an} tờ vì đã có nội dung hoặc phiếu chấm`} : {})};
    }
    if (a === 'saveCriteria') { let n = D.criteria.length; D.criteria = structuredClone(d.criteria).map(c => ({...c, id: c.id || 'HM' + (++n)})); return qt() }
    if (a === 'saveSettings') { D.settings = {...d.settings}; return qt() }
    const rows = cfg().papers.map(p => { const l = phieu.filter(x => x.p === p.id);
      return {id: p.id, name: p.name, unit: p.unit, votes: l.length, avg: tb(l.map(x => tong(x.s))), by: Object.fromEntries(cfg().criteria.map(c => [c.id, tb(l.map(x => x.s[c.id]).filter(Boolean))]))} }).sort((x, y) => (y.avg ?? -1) - (x.avg ?? -1));
    return {ok: true, config: cfg(), rows, votes: phieu.length, voters: new Set(phieu.map(x => x.u)).size};
  };
})();
