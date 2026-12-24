const searchableSites = [
    {
        title: 'Bluebird',
        href: '../index.html',
        categories: ['Products'],
        keywords: ['home', 'browser', 'technology', 'account', 'services'],
        summary: 'Explore Bluebird products, services, and the Bluebird universe.'
    },
    {
        title: 'The Blend',
        href: '../the-blend/index.html',
        categories: ['Products', 'Music'],
        keywords: ['music', 'games', 'playlists', 'songs', 'listening'],
        summary: 'Explore music, games, and features from the Blend.'
    },
    {
        title: 'Song of the Week',
        href: '../the-blend/song-of-the-week/index.html',
        categories: ['Music'],
        keywords: ['music', 'song', 'weekly', 'track', 'featured'],
        summary: 'See the featured Song of the Week.'
    },
    {
        title: 'The Collaborative Learning Project',
        href: '../collaborative-learning-project/index.html',
        categories: ['Learning'],
        keywords: ['students', 'study', 'tutoring', 'school', 'resources', 'learning'],
        summary: 'Find learning resources and information about the tutoring project.'
    },
    {
        title: 'About the Founder',
        href: '../links/index.html',
        categories: ['About'],
        keywords: ['founder', 'story', 'developer', 'coding', 'journey'],
        summary: 'Learn about the person and journey behind Bluebird.'
    },
    {
        title: 'Bluebird Browser',
        href: 'https://github.com/coder230-dev/bluebird_browser',
        external: true,
        categories: ['Products'],
        keywords: ['browser', 'web', 'github', 'software'],
        summary: 'Visit the Bluebird Browser project on GitHub.'
    },
    {
        title: 'Bluebird on GitHub',
        href: 'https://github.com/coder230-dev',
        external: true,
        categories: ['About'],
        keywords: ['github', 'source code', 'projects', 'developer'],
        summary: 'Browse Bluebird projects and repositories on GitHub.'
    }
];

const searchCategories = ['Products', 'Music', 'Learning', 'About'];
const relatedCategories = {
    Products: ['Music', 'Learning'],
    Music: ['Products'],
    Learning: ['Products'],
    About: ['Products']
};
const cacheKey = 'bluebird-search-index-v1';
const cacheLifetime = 10 * 60 * 1000;
const searchManifest = JSON.stringify(searchableSites);

const searchForm = document.getElementById('search-in-page-form');
const searchInput = document.getElementById('search-cont');
const searchKeyword = document.getElementById('search-keyword');
const searchStatus = document.getElementById('search-status');
const resultCount = document.getElementById('result-count');
const resultsContainer = document.getElementById('search-results');
const activeFiltersContainer = document.getElementById('active-filter-chips');
const suggestedFiltersContainer = document.getElementById('suggested-filter-chips');
const filterDivider = document.querySelector('.chips-container .divider');
const recommendationsSection = document.getElementById('recommendations-section');
const recommendationsContainer = document.getElementById('search-recommendations');
const previewDialog = document.getElementById('search-preview');
const previewFrame = document.getElementById('preview-frame');
const previewTitle = document.getElementById('preview-title');
const previewOpenPage = document.getElementById('preview-open-page');
const previewAnimationDuration = 200;

let indexedSites = [];
let selectedCategories = new Set();
let exactMatchOnly = false;
let previewCloseTimer = null;

function normalizeText(text) {
    return text.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
}

function getSearchTokens(query) {
    return normalizeText(query).match(/[\p{L}\p{N}]+/gu) || [];
}

function readCachedIndex() {
    try {
        const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
        if (
            cached &&
            cached.version === 1 &&
            cached.manifest === searchManifest &&
            Array.isArray(cached.sites) &&
            cached.sites.length === searchableSites.length &&
            Date.now() - cached.savedAt < cacheLifetime
        ) {
            return cached.sites;
        }
        sessionStorage.removeItem(cacheKey);
    } catch (error) {
        console.warn('Could not read the cached search index; rebuilding it.', error);
    }
    return null;
}

function saveCachedIndex(sites) {
    try {
        sessionStorage.setItem(cacheKey, JSON.stringify({
            version: 1,
            manifest: searchManifest,
            savedAt: Date.now(),
            sites
        }));
    } catch (error) {
        console.warn('Could not save the search index for this session.', error);
    }
}

function extractPageBlocks(document, site) {
    const content = document.querySelector('main') || document.body;
    content.querySelectorAll('script, style, noscript, nav, footer, form').forEach(element => element.remove());

    const blocks = [];
    let heading = site.title;
    content.querySelectorAll('h1, h2, h3, p, li').forEach(element => {
        const text = element.textContent.replace(/\s+/g, ' ').trim();
        if (!text) return;
        if (element.matches('h1, h2, h3')) {
            heading = text;
        } else if (text.length > 12) {
            blocks.push({ heading, text });
        }
    });

    const imageDescriptions = Array.from(content.querySelectorAll('img[alt]'))
        .map(image => image.alt.trim())
        .filter(Boolean);
    if (imageDescriptions.length) {
        blocks.push({ heading: 'Image descriptions', text: imageDescriptions.join('. ') });
    }

    if (!blocks.length) {
        const text = content.textContent.replace(/\s+/g, ' ').trim();
        if (text) blocks.push({ heading: site.title, text });
    }
    return blocks;
}

async function fetchSiteContent(site) {
    if (site.external) {
        return { ...site, blocks: [{ heading: site.title, text: site.summary }] };
    }

    const url = new URL(site.href, window.location.href);
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Could not index "${site.title}" (${response.status} ${response.statusText}).`);
    }

    const html = await response.text();
    const parsedDocument = new DOMParser().parseFromString(html, 'text/html');
    return {
        ...site,
        href: url.href,
        title: site.title || parsedDocument.title,
        blocks: extractPageBlocks(parsedDocument, site)
    };
}

async function loadSearchIndex() {
    const cachedSites = readCachedIndex();
    if (cachedSites) return cachedSites;

    searchStatus.textContent = 'Loading pages for search…';
    const sites = await Promise.all(searchableSites.map(fetchSiteContent));
    saveCachedIndex(sites);
    return sites;
}

function createFilterChip(label, active, onClick) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `chip${active ? ' is-active' : ''}`;
    chip.textContent = label;
    chip.setAttribute('aria-pressed', String(active));
    chip.addEventListener('click', onClick);
    return chip;
}

function renderFilters() {
    activeFiltersContainer.replaceChildren();
    suggestedFiltersContainer.replaceChildren();

    if (selectedCategories.size === 0) {
        activeFiltersContainer.appendChild(createFilterChip('All', true, () => {
            selectedCategories.clear();
            renderFilters();
            renderSearch(searchInput.value);
        }));
    } else {
        selectedCategories.forEach(category => {
            activeFiltersContainer.appendChild(createFilterChip(category, true, () => {
                selectedCategories.delete(category);
                renderFilters();
                renderSearch(searchInput.value);
            }));
        });
        suggestedFiltersContainer.appendChild(createFilterChip('All', false, () => {
            selectedCategories.clear();
            renderFilters();
            renderSearch(searchInput.value);
        }));
    }

    if (exactMatchOnly) {
        activeFiltersContainer.appendChild(createFilterChip('Exact match', true, () => {
            exactMatchOnly = false;
            renderFilters();
            renderSearch(searchInput.value);
        }));
    } else {
        suggestedFiltersContainer.appendChild(createFilterChip('Exact match', false, () => {
            exactMatchOnly = true;
            renderFilters();
            renderSearch(searchInput.value);
        }));
    }

    searchCategories.forEach(category => {
        if (selectedCategories.has(category)) return;
        suggestedFiltersContainer.appendChild(createFilterChip(category, false, () => {
            selectedCategories.add(category);
            renderFilters();
            renderSearch(searchInput.value);
        }));
    });

    filterDivider.hidden = suggestedFiltersContainer.childElementCount === 0;
}

function scoreSite(site, query, tokens) {
    const title = normalizeText(site.title);
    const metadata = normalizeText([
        site.summary,
        ...(site.categories || []),
        ...(site.keywords || [])
    ].join(' '));
    const body = normalizeText((site.blocks || []).map(block => block.text).join(' '));
    const allText = `${title} ${metadata} ${body}`;
    const phrase = normalizeText(query);

    if (exactMatchOnly && !allText.includes(phrase)) return 0;

    let score = 0;
    let matchedTokens = 0;
    tokens.forEach(token => {
        let tokenScore = 0;
        if (title.includes(token)) tokenScore += 8;
        if (metadata.includes(token)) tokenScore += 5;
        if (body.includes(token)) tokenScore += 1;
        if (tokenScore) {
            matchedTokens += 1;
            score += tokenScore;
        }
    });

    if (!matchedTokens) return 0;
    if (allText.includes(phrase)) score += 8;
    return score;
}

function getMatchingBlock(site, tokens) {
    return site.blocks.find(block => tokens.some(token => normalizeText(block.text).includes(token))) ||
        site.blocks[0] ||
        { heading: site.title, text: site.summary };
}

function createHighlightedText(text, tokens) {
    const fragment = document.createDocumentFragment();
    if (!tokens.length) {
        fragment.appendChild(document.createTextNode(text));
        return fragment;
    }

    const pattern = new RegExp(`(${tokens.slice().sort((a, b) => b.length - a.length).map(escapeRegExp).join('|')})`, 'gi');
    text.split(pattern).forEach(part => {
        if (tokens.some(token => normalizeText(token) === normalizeText(part))) {
            const mark = document.createElement('mark');
            mark.textContent = part;
            fragment.appendChild(mark);
        } else {
            fragment.appendChild(document.createTextNode(part));
        }
    });
    return fragment;
}

function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function makeExcerpt(text, tokens) {
    const normalized = normalizeText(text);
    const firstMatch = tokens
        .map(token => normalized.indexOf(token))
        .filter(index => index >= 0)
        .sort((a, b) => a - b)[0];
    if (firstMatch === undefined || text.length <= 220) return text;

    let start = Math.max(0, firstMatch - 80);
    let end = Math.min(text.length, start + 220);
    if (start > 0) {
        const nextSpace = text.indexOf(' ', start);
        if (nextSpace >= 0 && nextSpace < firstMatch) start = nextSpace + 1;
    }
    if (end < text.length) {
        const lastSpace = text.lastIndexOf(' ', end);
        if (lastSpace > firstMatch) end = lastSpace;
    }
    return `${start ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
}

function createResultRow(site, query, recommended = false) {
    const tokens = getSearchTokens(query);
    const block = recommended
        ? { heading: 'Related topic', text: site.summary }
        : getMatchingBlock(site, tokens);
    const row = document.createElement('article');
    row.className = `search-result-row${recommended ? ' is-recommended' : ''}`;

    const content = document.createElement('div');
    content.className = 'search-result-content';
    const metadata = document.createElement('div');
    metadata.className = 'search-result-meta';
    const category = document.createElement('span');
    category.className = 'search-result-category';
    category.textContent = (site.categories || []).join(' · ');
    metadata.appendChild(category);
    if (recommended) {
        const recommendationLabel = document.createElement('span');
        recommendationLabel.className = 'search-result-recommendation';
        recommendationLabel.textContent = 'Recommended';
        metadata.appendChild(recommendationLabel);
    }
    content.appendChild(metadata);

    const title = document.createElement('h3');
    const titleLink = document.createElement('a');
    titleLink.href = site.href;
    titleLink.textContent = site.title;
    if (site.external) {
        titleLink.target = '_blank';
        titleLink.rel = 'noopener noreferrer';
    }
    title.appendChild(titleLink);
    content.appendChild(title);

    const location = document.createElement('p');
    location.className = 'search-result-location';
    location.textContent = `Found in: ${block.heading}`;
    content.appendChild(location);

    const excerpt = document.createElement('p');
    excerpt.className = 'search-result-excerpt';
    excerpt.appendChild(createHighlightedText(makeExcerpt(block.text, tokens), tokens));
    content.appendChild(excerpt);

    const actions = document.createElement('div');
    actions.className = 'search-result-actions';
    if (!site.external) {
        const previewButton = document.createElement('button');
        previewButton.type = 'button';
        previewButton.className = 'preview-button';
        previewButton.textContent = 'Preview';
        previewButton.setAttribute('aria-label', `Preview ${site.title}`);
        previewButton.addEventListener('click', () => showPreview(site));
        actions.appendChild(previewButton);
    }
    const openLink = document.createElement('a');
    openLink.className = 'open-result-link';
    openLink.href = site.href;
    openLink.textContent = site.external ? 'Visit page' : 'Open page';
    if (site.external) {
        openLink.target = '_blank';
        openLink.rel = 'noopener noreferrer';
    }
    actions.appendChild(openLink);
    row.append(content, actions);
    return row;
}

function showPreview(site) {
    previewTitle.textContent = site.title;
    previewOpenPage.href = site.href;
    previewFrame.title = `Preview of ${site.title}`;
    previewFrame.src = site.href;
    previewDialog.classList.add('preview-opening');
    previewDialog.showModal();
    previewDialog.getBoundingClientRect();
    previewDialog.classList.remove('preview-opening');
}

function closePreview() {
    if (!previewDialog.open || previewDialog.classList.contains('preview-closing')) return;
    previewDialog.classList.add('preview-closing');
    previewCloseTimer = window.setTimeout(() => {
        if (previewDialog.open && previewDialog.classList.contains('preview-closing')) {
            previewDialog.close();
        }
    }, previewAnimationDuration);
}

function getRecommendations(matches, query) {
    if (!matches.length) return [];
    const matchedUrls = new Set(matches.map(site => site.href));
    const matchedCategories = new Set(matches.flatMap(site => site.categories || []));
    const recommendationCategories = new Set(matchedCategories);
    matchedCategories.forEach(category => {
        (relatedCategories[category] || []).forEach(related => recommendationCategories.add(related));
    });
    const tokens = getSearchTokens(query);

    return indexedSites
        .filter(site => !matchedUrls.has(site.href))
        .map(site => {
            const sharedCategories = (site.categories || []).filter(category => recommendationCategories.has(category)).length;
            const tokenMatches = tokens.filter(token =>
                normalizeText(`${site.title} ${site.summary} ${(site.keywords || []).join(' ')}`).includes(token)
            ).length;
            return { site, score: sharedCategories * 3 + tokenMatches };
        })
        .filter(result => result.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(result => result.site);
}

function renderSearch(query) {
    const cleanQuery = query.trim();
    searchKeyword.textContent = cleanQuery
        ? `Showing results for “${cleanQuery}”`
        : 'Search pages and resources across Bluebird.';
    resultsContainer.replaceChildren();
    recommendationsContainer.replaceChildren();
    recommendationsSection.hidden = true;

    if (!cleanQuery) {
        resultCount.textContent = '';
        const prompt = document.createElement('p');
        prompt.className = 'search-empty-state';
        prompt.textContent = 'Enter a search to find pages, products, and resources.';
        resultsContainer.appendChild(prompt);
        return;
    }

    const tokens = getSearchTokens(cleanQuery);
    const matches = indexedSites
        .map(site => ({ site, score: scoreSite(site, cleanQuery, tokens) }))
        .filter(result => result.score > 0)
        .filter(result => !selectedCategories.size || result.site.categories.some(category => selectedCategories.has(category)))
        .sort((a, b) => b.score - a.score)
        .map(result => result.site);

    resultCount.textContent = `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`;
    if (matches.length) {
        const fragment = document.createDocumentFragment();
        matches.forEach(site => fragment.appendChild(createResultRow(site, cleanQuery)));
        resultsContainer.appendChild(fragment);
    } else {
        const empty = document.createElement('p');
        empty.className = 'search-empty-state';
        empty.textContent = `No results for “${cleanQuery}”. Try removing a filter or changing the search terms.`;
        resultsContainer.appendChild(empty);
    }

    const recommendations = getRecommendations(matches, cleanQuery)
        .filter(site => !selectedCategories.size || site.categories.some(category => selectedCategories.has(category)));
    if (recommendations.length) {
        recommendationsSection.hidden = false;
        const fragment = document.createDocumentFragment();
        recommendations.forEach(site => fragment.appendChild(createResultRow(site, cleanQuery, true)));
        recommendationsContainer.appendChild(fragment);
    }
}

searchForm.addEventListener('submit', event => {
    event.preventDefault();
    const url = new URL(window.location.href);
    const query = searchInput.value.trim();
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
    renderSearch(query);
});

searchInput.addEventListener('input', () => renderSearch(searchInput.value));
document.getElementById('preview-close').addEventListener('click', closePreview);
previewDialog.addEventListener('cancel', event => {
    event.preventDefault();
    closePreview();
});
previewDialog.addEventListener('close', () => {
    if (previewCloseTimer !== null) {
        window.clearTimeout(previewCloseTimer);
        previewCloseTimer = null;
    }
    previewDialog.classList.remove('preview-opening', 'preview-closing');
    previewFrame.removeAttribute('src');
});
previewDialog.addEventListener('click', event => {
    if (event.target === previewDialog) closePreview();
});

const initialQuery = new URLSearchParams(window.location.search).get('q') || '';
searchInput.value = initialQuery;
renderFilters();

loadSearchIndex()
    .then(sites => {
        indexedSites = sites;
        searchStatus.textContent = '';
        renderSearch(searchInput.value);
    })
    .catch(error => {
        console.error('Failed to load the searchable pages.', error);
        searchStatus.textContent = 'Search could not load pages. Please refresh and try again.';
    });
