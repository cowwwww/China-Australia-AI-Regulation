const el = id => document.getElementById(id);
const node = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
const link = (text, href) => Object.assign(node("a", text), {href});
async function read(name) {
  const response = await fetch("data/" + name + ".json");
  if (!response.ok) throw Error(name);
  return response.json();
}
async function start() {
  const [records, sources] = await Promise.all([read("requirements"),read("sources")]);
  const topics = [...new Set(records.map(row => row.topic))];
  for (const topic of topics) el("topic").add(new Option(topic,topic));
  function render() {
    const terms = el("query").value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const rows = records.filter(row => {
      const source = sources.find(s => s.id === row.source);
      const text = Object.values(row).concat(source.publisher,source.title).join(" ").toLowerCase();
      return terms.every(term => text.includes(term)) && (!el("topic").value || row.topic === el("topic").value)
        && (!el("kind").value || row.kind === el("kind").value);
    });
    el("results").replaceChildren();
    el("count").textContent = rows.length ? "匹配 "+rows.length+" 条记录" : "没有匹配条目。试试减少关键词或调整筛选条件。";
    for (const topic of topics.filter(t=>rows.some(r=>r.topic===t))) {
      const section = document.createElement("section"), grid = document.createElement("div");
      grid.className="grid"; section.append(node("h2",topic),grid);
      for (const [code,label] of [["CN","中国大陆"],["AU","澳大利亚"]]) {
        const col=document.createElement("div"); col.className="column"; col.append(node("h3",label));
        const matches=rows.filter(r=>r.topic===topic && r.jurisdiction===code);
        if (!matches.length) col.append(node("p","当前条件下无匹配条目。"));
        for (const r of matches) {
          const s=sources.find(s=>s.id===r.source), card=document.createElement("article");
          card.append(node("h4",r.title),node("small",r.id+" · "+r.kind+" · 核对 "+r.reviewed),
            node("p","适用条件　"+r.scope),node("p",r.requirement),node("small",r.pinpoint),link(s.title,s.url));
          if(s.legislation) card.append(" · ",link("法规原文",s.legislation));
          col.append(card);
        }
        grid.append(col);
      }
      el("results").append(section);
    }
  }
  el("filters").onsubmit=e=>e.preventDefault();
  el("filters").addEventListener("input", render); render();
}
start().catch(()=>{el("count").textContent="数据加载失败，请刷新页面。";});
