// The blog uses calendar dates (YYYY-MM-DD) in China Standard Time.
export function todayInChina(now = Date.now()) {
  return new Date(now + 8 * 3600000).toISOString().slice(0, 10);
}

export function monthStart(today: string) {
  const [year, month, day] = today.split('-').map(Number);
  const last = new Date(Date.UTC(year, month - 1, 0));
  last.setUTCDate(Math.min(day, last.getUTCDate()));
  return last.toISOString().slice(0, 10);
}

export function isRecent(date: string, today: string) {
  return date >= monthStart(today) && date <= today;
}

// Static pages can stay open across midnight or return from the back/forward cache.
export function refreshDaily(update: () => void) {
  let timer: number;
  function refresh() {
    window.clearTimeout(timer);
    update();
    const nextDay = Date.parse(todayInChina() + 'T00:00:00+08:00') + 86400000;
    timer = window.setTimeout(refresh, nextDay - Date.now());
  }
  refresh();
  window.addEventListener('pageshow', refresh);
}

export function selectBoard<T extends { id: string; date: string; annual: boolean }>(
  posts: T[], today: string,
) {
  const published = posts.filter(post => post.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const latest = published[0];
  const journal = published.find(post => post.annual);
  return {
    latest,
    annual: journal === latest ? undefined : journal,
    recent: published.filter(post => post !== latest && post !== journal && isRecent(post.date, today)),
  };
}
