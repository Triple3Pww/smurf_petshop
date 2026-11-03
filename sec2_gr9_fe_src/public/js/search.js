/**
 * search.js — Search page logic.
 *
 *   - Pre-fills filter inputs from URL params (?pet=, ?category=, ?brand=, ?search=, ?weight=).
 *   - Calls /api/products with the active filters and renders a paginated grid.
 *   - Builds dynamic sidebar facets (Pet / Category / Brand) with live counts and
 *     populates the Brand and Weight <select> options from real DB data so the
 *     dropdown values can never mismatch the filter logic.
 *   - Wires Sort, In-Stock-Only, CLEAR, and pagination controls.
 */
const PAGE_SIZE = 9;
let currentPage = 1;
let allFacets = { pets: [], categories: [], brands: [] };

document.addEventListener('DOMContentLoaded', async () => {
    // Pre-fill from URL params (links from index.html, footer, header use these)
    const searchParam = getQueryParam('search');
    const petParam = getQueryParam('pet');
    const categoryParam = getQueryParam('category');
    const brandParam = getQueryParam('brand');
    const weightParam = getQueryParam('weight');

    if (searchParam) document.getElementById('searchInputField').value = searchParam;
    if (petParam) document.getElementById('petTypeSelect').value = petParam;

    await loadFacets({ category: categoryParam, brand: brandParam, weight: weightParam });
    fetchSearchResults();

    // Form submit (Enter on input or SEARCH click)
    document.getElementById('topSearchForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        currentPage = 1;
        fetchSearchResults();
    });
    document.getElementById('sortSelect')?.addEventListener('change', () => {
        currentPage = 1;
        fetchSearchResults();
    });
    document.getElementById('inStockOnly')?.addEventListener('change', () => {
        currentPage = 1;
        fetchSearchResults();
    });
    document.getElementById('resetFilters')?.addEventListener('click', () => {
        document.getElementById('searchInputField').value = '';
        document.getElementById('petTypeSelect').value = '';
        document.getElementById('foodCatSelect').value = '';
        document.getElementById('brandSelect').value = '';
        document.getElementById('weightSelect').value = '';
        document.getElementById('minPriceInput').value = '';
        document.getElementById('maxPriceInput').value = '';
        const sortEl = document.getElementById('sortSelect');
        if (sortEl) sortEl.value = '';
        const stockEl = document.getElementById('inStockOnly');
        if (stockEl) stockEl.checked = false;
        currentPage = 1;
        fetchSearchResults();
    });
});

// Load full product list once to derive facets (counts), populate select boxes, render sidebar
async function loadFacets(preselect = {}) {
    try {
        const response = await fetch(`${API_URL}/products`);
        const products = await response.json();
        if (!Array.isArray(products)) return;

        const countBy = (key) => {
            const map = new Map();
            for (const p of products) {
                const v = p[key];
                if (v == null || v === '') continue;
                map.set(v, (map.get(v) || 0) + 1);
            }
            return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
        };

        allFacets.pets = countBy('pet_type');
        allFacets.categories = countBy('category_name');
        allFacets.brands = countBy('brand');
        // Weight values come straight from the DB so the dropdown can never mismatch the data
        allFacets.weights = countBy('weight').sort((a, b) => parseFloatWeight(a[0]) - parseFloatWeight(b[0]));

        fillSelect('foodCatSelect', allFacets.categories.map(([v]) => v), preselect.category);
        fillSelect('brandSelect', allFacets.brands.map(([v]) => v), preselect.brand);
        fillSelect('weightSelect', allFacets.weights.map(([v]) => v), preselect.weight);

        renderSidebar();
    } catch (err) {
        console.error('Failed to load facets:', err);
    }
}

// Approximate sort key for weight strings like "100 g", "1 Kg.", "1.5 Kg."
function parseFloatWeight(s) {
    const m = String(s).match(/([\d.]+)\s*(k?g)/i);
    if (!m) return Number.MAX_SAFE_INTEGER;
    const n = parseFloat(m[1]);
    return m[2].toLowerCase().startsWith('k') ? n * 1000 : n;
}

function fillSelect(selectId, values, preselect) {
    const select = document.getElementById(selectId);
    if (!select) return;
    // Preserve the leading "" option, drop everything else
    while (select.options.length > 1) select.remove(1);
    for (const v of values) {
        const opt = document.createElement('option');
        opt.value = v;
        opt.textContent = v;
        select.appendChild(opt);
    }
    if (preselect) select.value = preselect;
}

function renderSidebar() {
    renderFacetList('sidebarPetList', allFacets.pets, 'petTypeSelect');
    renderFacetList('sidebarCategoryList', allFacets.categories, 'foodCatSelect');
    renderFacetList('sidebarBrandList', allFacets.brands, 'brandSelect');
}

function renderFacetList(containerId, items, syncSelectId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const currentValue = document.getElementById(syncSelectId)?.value || '';
    container.innerHTML = items.map(([value, count]) => `
        <label class="filter-item" style="cursor: pointer;">
            <input type="radio" name="${containerId}" value="${escapeAttr(value)}" ${value === currentValue ? 'checked' : ''}>
            ${escapeHtml(value)}
            <span class="filter-count">${count}</span>
        </label>
    `).join('') + `
        <label class="filter-item" style="cursor: pointer; color: var(--text-muted);">
            <input type="radio" name="${containerId}" value="" ${currentValue === '' ? 'checked' : ''}>
            All
        </label>
    `;
    container.querySelectorAll('input[type=radio]').forEach((input) => {
        input.addEventListener('change', () => {
            const select = document.getElementById(syncSelectId);
            if (select) select.value = input.value;
            currentPage = 1;
            fetchSearchResults();
        });
    });
}

async function fetchSearchResults() {
    const grid = document.getElementById('searchResults');
    const titleEl = document.getElementById('resultsTitle');
    const paginationEl = document.getElementById('paginationContainer');
    try {
        grid.innerHTML = '<div style="text-align: center; grid-column: span 3; padding: 100px;">Searching products...</div>';

        const search = document.getElementById('searchInputField').value;
        const pet = document.getElementById('petTypeSelect').value;
        const category = document.getElementById('foodCatSelect').value;
        const brand = document.getElementById('brandSelect').value;
        const weight = document.getElementById('weightSelect').value;
        const minPrice = document.getElementById('minPriceInput').value;
        const maxPrice = document.getElementById('maxPriceInput').value;
        const sort = document.getElementById('sortSelect')?.value || '';
        const inStockOnly = document.getElementById('inStockOnly')?.checked || false;

        const params = new URLSearchParams();
        if (pet) params.set('pet_type', pet);
        if (category) params.set('category', category);
        if (brand) params.set('brand', brand);
        if (search) params.set('search', search);
        if (weight) params.set('weight', weight);
        if (minPrice) params.set('min_price', minPrice);
        if (maxPrice) params.set('max_price', maxPrice);
        if (sort) params.set('sort', sort);

        const response = await fetch(`${API_URL}/products?${params.toString()}`);
        let products = await response.json();

        if (!Array.isArray(products)) {
            console.error('API Error:', products.error || 'Unknown error');
            grid.innerHTML = `<div style="text-align: center; grid-column: span 3; padding: 100px; color: #E74C3C;">
                Error loading products: ${products.error || 'Server error'}
            </div>`;
            if (titleEl) titleEl.textContent = 'Search Results';
            if (paginationEl) paginationEl.innerHTML = '';
            return;
        }

        if (inStockOnly) products = products.filter(p => Number(p.stock) > 0);

        // Update sidebar selection state to match current filters
        renderSidebar();

        if (titleEl) titleEl.textContent = `Search Results (${products.length})`;

        if (products.length === 0) {
            grid.innerHTML = '<div style="text-align: center; grid-column: span 3; padding: 100px;">No products match your search.</div>';
            if (paginationEl) paginationEl.innerHTML = '';
            return;
        }

        const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
        if (currentPage > totalPages) currentPage = totalPages;
        const pageStart = (currentPage - 1) * PAGE_SIZE;
        const pageProducts = products.slice(pageStart, pageStart + PAGE_SIZE);

        grid.innerHTML = pageProducts.map(renderProductCard).join('');
        renderPagination(totalPages);

        if (window.lucide) window.lucide.createIcons();
    } catch (err) {
        console.error('Error searching:', err);
        grid.innerHTML = `<div style="text-align: center; grid-column: span 3; padding: 100px; color: #E74C3C;">Network error. Is the server running?</div>`;
        if (titleEl) titleEl.textContent = 'Search Results';
        if (paginationEl) paginationEl.innerHTML = '';
    }
}

function renderProductCard(product) {
    return `
        <div class="product-card">
            <div class="card-wishlist">
                <i data-lucide="heart" size="18"></i>
            </div>
            <a href="product.html?id=${product.product_id}">
                <div class="product-image">
                    <img src="${product.image_url}" alt="${escapeAttr(product.name)}">
                </div>
            </a>
            <div class="product-info">
                <p class="product-cat" style="color: var(--primary); font-weight: 700; font-size: 11px;">${escapeHtml(product.brand)}</p>
                <h3 class="product-name" style="margin: 8px 0;"><a href="product.html?id=${product.product_id}">${escapeHtml(product.name)}</a></h3>
                <div style="display: flex; align-items: center; gap: 5px; margin-bottom: 15px;">
                    ${renderStars(product.rating)}
                    <span style="font-size: 12px; color: var(--text-muted); margin-left: 4px;">${product.rating} (${product.review_count} reviews)</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span class="product-price" style="font-size: 22px;">฿${parseFloat(product.price).toLocaleString()}</span>
                    <button class="btn-icon-cart" type="button">
                        <i data-lucide="shopping-cart" size="18"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function renderStars(rating) {
    const r = Math.round(parseFloat(rating) || 0);
    let html = '';
    for (let i = 1; i <= 5; i++) {
        const fill = i <= r ? '#FFD700' : '#E9ECEF';
        html += `<i data-lucide="star" fill="${fill}" size="14" color="${fill}"></i>`;
    }
    return html;
}

function renderPagination(totalPages) {
    const el = document.getElementById('paginationContainer');
    if (!el) return;
    if (totalPages <= 1) { el.innerHTML = ''; return; }

    const button = (label, page, opts = {}) => {
        const cls = `page-dot-btn${opts.active ? ' active' : ''}`;
        const disabled = opts.disabled ? 'disabled' : '';
        return `<button type="button" class="${cls}" data-page="${page}" ${disabled}>${label}</button>`;
    };

    let html = button('<i data-lucide="chevron-left" size="18"></i>', currentPage - 1, { disabled: currentPage === 1 });
    for (let p = 1; p <= totalPages; p++) {
        html += button(String(p), p, { active: p === currentPage });
    }
    html += button('<i data-lucide="chevron-right" size="18"></i>', currentPage + 1, { disabled: currentPage === totalPages });
    el.innerHTML = html;

    el.querySelectorAll('button[data-page]').forEach(btn => {
        btn.addEventListener('click', () => {
            const p = Number(btn.getAttribute('data-page'));
            if (!Number.isFinite(p) || p < 1 || p > totalPages) return;
            currentPage = p;
            fetchSearchResults();
            window.scrollTo({ top: el.offsetTop - 100, behavior: 'smooth' });
        });
    });
}

function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function escapeAttr(s) {
    return escapeHtml(s);
}
