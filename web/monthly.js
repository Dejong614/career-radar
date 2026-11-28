const tracks = ["traffic", "insurance", "av"];
const kind = document.querySelector("#kind");
const query = document.querySelector("#query");
const rows = document.querySelector("#rows");
const statusText = document.querySelector("#status");

function render(months) {
  const dates = Object.keys(months).sort();
  rows.replaceChildren();
  if (!dates.length) {
    statusText.textContent = "暂无历史观测。";
    return;
  }
  const result = [];
  const cursor = new Date(dates[0] + "-01T00:00:00Z");
  const term = query.value.trim().toLowerCase();
  while (cursor.toISOString().slice(0, 7) <= dates.at(-1)) {
    const month = cursor.toISOString().slice(0, 7);
    const frame = months[month];
    const counts = tracks.map(track => {
      if (!frame || (track === "traffic" && kind.value === "job" && !frame.traffic_jobs)) return null;
      return frame.jobs.filter(([field, type, title]) =>
        field === track && type === kind.value && title.toLowerCase().includes(term)).length;
    });
    result.push({month, frame, counts});
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  const maximum = Math.max(1, ...result.flatMap(row => row.counts));
  for (const {month, frame, counts} of result) {
    const row = rows.insertRow();
    row.insertCell().textContent = month;
    for (const count of counts) {
      const cell = row.insertCell();
      cell.textContent = count === null ? "—" : String(count);
      if (count > 0) {
        const bar = document.createElement("div");
        bar.style.cssText = "height:4px;background:#276349;width:" + (100 * count / maximum) + "%";
        cell.append(bar);
      }
    }
    row.insertCell().textContent = frame?.at.slice(0, 10) || "—";
    row.insertCell().textContent = frame?.sources ?? "—";
  }
  statusText.textContent = "有实际观测的月份：" + dates.length;
}

fetch("data/monthly.json").then(response => {
  if (!response.ok) throw Error(response.status);
  return response.json();
}).then(months => {
  render(months);
  kind.addEventListener("change", () => render(months));
  query.addEventListener("input", () => render(months));
}).catch(() => { statusText.textContent = "月度数据读取失败，请刷新重试。"; });
