const input = document.querySelector('#company-search');
const status = document.querySelector('#search-status');
const results = document.querySelector('#search-results');
const fold = (value) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
const format = new Intl.NumberFormat('en-US');
let index;

function loadIndex() {
    index ??= fetch('/companies.json').then(async (response) => {
        if (!response.ok) throw new Error('Company index unavailable');
        const rows = await response.json();
        return rows.map((row) => [fold(row[0]), row]);
    }).catch((error) => {
        index = undefined;
        throw error;
    });
    return index;
}

function result([name, slug, count, board, capped]) {
    const item = document.createElement('li');
    const label = document.createElement('span');
    const link = document.createElement('a');
    link.href = `/company/${encodeURIComponent(slug)}/`;
    link.textContent = name;
    label.append(link);
    if (board) {
        const detail = document.createElement('small');
        detail.textContent = board;
        label.append(detail);
    }
    const total = document.createElement('span');
    total.className = 'number';
    total.textContent = `${format.format(count)}${capped ? '+' : ''} postings`;
    item.append(label, total);
    return item;
}

input.addEventListener('focus', () => { loadIndex().catch(() => {}); }, { once: true });
input.addEventListener('input', async () => {
    const query = fold(input.value);
    results.replaceChildren();
    status.textContent = '';
    if (!query) return;
    status.textContent = 'Searching…';
    let companies;
    try {
        companies = await loadIndex();
    } catch {
        if (query === fold(input.value)) status.textContent = 'Search unavailable. Browse by ATS or role below.';
        return;
    }
    if (query !== fold(input.value)) return;
    const matches = companies.filter(([name]) => name.includes(query));
    const visible = matches.slice(0, 12);
    results.replaceChildren(...visible.map(([, company]) => result(company)));
    status.textContent = !matches.length ? 'No matching company profiles.' : matches.length > visible.length
        ? `Showing ${visible.length} of ${format.format(matches.length)} matches. Refine your search for more specific results.`
        : `${matches.length} ${matches.length === 1 ? 'matching profile' : 'matching profiles'}.`;
});
