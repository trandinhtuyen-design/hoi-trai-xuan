// Dữ liệu mẫu cho chế độ xem thử (khi config.js chưa có link API). Bản chính thức không dùng file này.
window.MAU = (() => {
  const items = Array.from({length: 5}, (_, i) => ({id: 'TM0' + (i + 1), name: 'Tiết mục số ' + (i + 1), unit: '', content: '', photos: [], show: true}));
  const D = {settings: {title: 'Văn Nghệ Hội Trại Xuân 2027', banner: '', guide: '', open: true}, items};
  const phieu = Array.from({length: 40 * 5}, (_, i) => ({u: 'mau-' + Math.floor(i / 5), p: items[i % 5].id, d: 5 + (Math.floor(i / 5) * 7 + i * i * 3 + (i % 5) * 2) % 6}));
  const cfg = () => ({...D.settings, clientId: '', items: D.items.filter(p => p.show)});
  const qt = () => structuredClone({ok: true, config: cfg(), items: D.items, settings: D.settings});
  return async (a, d) => {
    await new Promise(r => setTimeout(r, 250));
    const kem = () => ({scores: Object.fromEntries(phieu.filter(x => x.u === d.session).map(x => [x.p, x.d]))});
    if (a === 'boot') return {ok: true, config: structuredClone(cfg()), ...(d.session ? {user: {email: d.session, name: d.session}, ...kem()} : {})};
    if (a === 'score') {
      if (!D.settings.open) return {ok: false, error: 'closed'};
      if (kem().scores[d.item]) return {ok: false, error: 'done', ...kem()};
      phieu.push({u: d.session, p: d.item, d: d.score}); return {ok: true, ...kem()};
    }
    if (a === 'admin') return qt();
    if (a === 'upload') return {ok: true, id: d.data};
    if (a === 'saveItem') { const p = structuredClone(d.item), i = D.items.findIndex(x => x.id === p.id); if (i < 0) D.items.push({...p, id: 'TM' + String(D.items.length + 1).padStart(2, '0')}); else D.items[i] = p; return qt() }
    if (a === 'deleteItem') { const p = D.items.find(x => x.id === d.id); if (phieu.some(x => x.p === d.id)) { p.show = false; return {...qt(), note: 'Tiết mục đã có người chấm nên chỉ được ẩn'} } D.items = D.items.filter(x => x !== p); return qt() }
    if (a === 'saveSettings') { D.settings = {...d.settings, open: D.settings.open}; return qt() }
    if (a === 'setOpen') { D.settings.open = d.open; return qt() }
    const rows = cfg().items.map(p => { const x = phieu.filter(y => y.p === p.id).map(y => y.d), total = x.reduce((m, y) => m + y, 0); return {id: p.id, name: p.name, unit: p.unit, n: x.length, total, avg: x.length ? total / x.length : 0, dist: [5, 6, 7, 8, 9, 10].map(k => x.filter(y => y === k).length)} }).sort((x, y) => y.avg - x.avg);
    rows.forEach((r, i) => r.rank = !r.n ? null : i && rows[i - 1].avg === r.avg ? rows[i - 1].rank : i + 1);
    return {ok: true, rows, count: phieu.length, voters: new Set(phieu.map(x => x.u)).size};
  };
})();
