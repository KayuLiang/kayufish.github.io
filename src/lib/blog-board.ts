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

export function selectBoard<T extends { id: string; date: string; annual: boolean }>(
  posts: T[], today: string,
) {
  const published = posts.filter(post => post.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const latest = published[0];
  const journal = published.find(post => post.annual);
  const since = monthStart(today);
  return {
    latest,
    annual: journal === latest ? undefined : journal,
    recent: published.filter(post => post !== latest && post !== journal && post.date >= since),
  };
}
