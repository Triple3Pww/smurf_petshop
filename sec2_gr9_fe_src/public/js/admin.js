/**
 * admin.js — Admin Dashboard logic.
 *
 * Handles:
 *   - Auth gate (redirects to login.html if no admin in localStorage).
 *   - Loading the product inventory from /api/products with real pagination.
 *   - Add / Edit / Delete product modal (calls /api/admin/products *).
 *   - The Category <select> in the modal is populated from /api/categories
 *     so the admin picks a category by name, not by guessing the ID.
 *   - Logout button.
 */
// API base URL is injected by the front-end server via /config.js (see frontend-server.js).
const ADMIN_API = window.API_BASE_URL || 'http://localhost:5001/api';
const ADMIN_PAGE_SIZE = 5;
const LOW_STOCK_THRESHOLD = 20;

let allAdminProducts = [];
let adminCurrentPage = 1;
let adminSearchQuery = '';
let adminFilter = 'all'; // 'all' | 'cat:<name>' | 'lowstock'

document.addEventListener('DOMContentLoaded', () => {
    // Auth gate
    const adminUser = localStorage.getItem('adminUser');
    if (!adminUser && window.location.pathname.includes('admin-dashboard.html')) {
        window.location.href = 'login.html';
        return;
    }

    if (document.getElementById('adminProductTableRefined')) {
        loadCategories();
        loadAdminProducts();
        wireAdminSearchAndFilter();
    }

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.onclick = (e) => {
            e.preventDefault();
            localStorage.removeItem('adminUser');
            window.location.href = 'login.html';
        };
    }
});

// Populate the Category <select> in the modal from the live categories list.
async function loadCategories() {
    const select = document.getElementById('prodCategory');
    if (!select) return;
    try {
        const res = await fetch(`${ADMIN_API}/categories`);
        const cats = await res.json();
        if (!Array.isArray(cats)) return;

        select.innerHTML = '<option value="">Select category…</option>' +
            cats.map(c =>
                `<option value="${c.category_id}">${escapeHtml(c.name)}${c.pet_type ? ` — ${escapeHtml(c.pet_type)}` : ''}</option>`
            ).join('');
    } catch (err) {
        console.error('Failed to load categories:', err);
        select.innerHTML = '<option value="">(failed to load)</option>';
    }
}

async function loadAdminProducts() {
    try {
        const response = await fetch(`${ADMIN_API}/products`);
        const products = await response.json();
        allAdminProducts = Array.isArray(products) ? products : [];
        renderAdminPage();
    } catch (err) {
        console.error('Error loading inventory:', err);
        const table = document.getElementById('adminProductTableRefined');
        if (table) {
            table.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px; color: #E74C3C;">Failed to load inventory. Is the back-end running?</td></tr>';
        }
    }
}

// Apply the current search query + filter pill against allAdminProducts.
function getFilteredAdminProducts() {
    const q = adminSearchQuery.trim().toLowerCase();
    return allAdminProducts.filter(p => {
        // Search across name, brand, category_name.
        if (q) {
            const haystack = `${p.name || ''} ${p.brand || ''} ${p.category_name || ''}`.toLowerCase();
            if (!haystack.includes(q)) return false;
        }
        // Filter pill.
        if (adminFilter === 'lowstock') {
            return Number(p.stock) < LOW_STOCK_THRESHOLD;
        }
        if (adminFilter && adminFilter.startsWith('cat:')) {
            const cat = adminFilter.slice(4);
            return (p.category_name || '') === cat;
        }
        return true; // 'all'
    });
}

// Wire up the search input and filter pills (called once on DOM ready).
function wireAdminSearchAndFilter() {
    const searchInput = document.getElementById('adminSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            adminSearchQuery = e.target.value;
            adminCurrentPage = 1;
            renderAdminPage();
        });
    }

    const pillsContainer = document.getElementById('adminFilterPills');
    if (pillsContainer) {
        pillsContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.filter-pill');
            if (!btn) return;
            adminFilter = btn.getAttribute('data-filter') || 'all';
            adminCurrentPage = 1;
            pillsContainer.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderAdminPage();
        });
    }
}

function renderAdminPage() {
    const table = document.getElementById('adminProductTableRefined');
    const pagination = document.getElementById('adminPagination');
    if (!table) return;

    const filtered = getFilteredAdminProducts();
    const total = filtered.length;

    if (total === 0) {
        const emptyMsg = allAdminProducts.length === 0
            ? 'No products found in inventory.'
            : 'No products match the current search/filter.';
        table.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 40px;">${emptyMsg}</td></tr>`;
        if (pagination) pagination.innerHTML = '';
        return;
    }

    const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
    if (adminCurrentPage > totalPages) adminCurrentPage = totalPages;
    if (adminCurrentPage < 1) adminCurrentPage = 1;

    const start = (adminCurrentPage - 1) * ADMIN_PAGE_SIZE;
    const end = Math.min(start + ADMIN_PAGE_SIZE, total);
    const pageProducts = filtered.slice(start, end);

    table.innerHTML = pageProducts.map(p => {
        const weightHtml = p.weight ? `<div class="weight-pill"><span>${escapeHtml(p.weight)}</span></div>` : '';
        const stockNum = Number(p.stock) || 0;
        const stockStatusClass = stockNum > 20 ? 'status-ok' : (stockNum > 0 ? 'status-warn' : '');
        const dataAttr = JSON.stringify(p).replace(/"/g, '&quot;').replace(/'/g, '&#39;');

        return `
            <tr>
                <td><img src="${p.image_url || ''}" width="60" style="border-radius: 8px;" alt=""></td>
                <td><div style="font-weight: 700;">${escapeHtml(p.name)}</div></td>
                <td>
                    <span class="cat-tag">${escapeHtml(p.category_name || '')}</span>
                    <div style="font-size: 13px; color: var(--text-muted);">${escapeHtml(p.brand || '')}</div>
                </td>
                <td style="color: var(--primary); font-weight: 700; font-size: 16px;">฿${parseFloat(p.price).toLocaleString()}</td>
                <td>${weightHtml}</td>
                <td>
                    <span class="status-dot ${stockStatusClass}"></span>
                    <span style="font-weight: 700;">${stockNum}</span>
                </td>
                <td>
                    <div style="display: flex; gap: 15px;">
                        <i data-lucide="edit-3" size="18" style="color: var(--text-muted); cursor: pointer;" onclick="openEditModal(this)" data-product='${dataAttr}'></i>
                        <i data-lucide="trash-2" size="18" style="color: var(--text-muted); cursor: pointer;" onclick="deleteProduct(${p.product_id})"></i>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    renderAdminPagination(start + 1, end, total, totalPages);

    if (window.lucide) window.lucide.createIcons();
}

function renderAdminPagination(from, to, total, totalPages) {
    const el = document.getElementById('adminPagination');
    if (!el) return;

    const infoText = `Showing ${from} to ${to} of ${total} products`;

    if (totalPages <= 1) {
        el.innerHTML = `<div style="margin-right: auto; color: var(--text-muted); font-size: 14px;">${infoText}</div>`;
        return;
    }

    const button = (label, page, opts = {}) => {
        const cls = `page-btn${opts.active ? ' active' : ''}`;
        const disabled = opts.disabled ? 'disabled' : '';
        return `<button type="button" class="${cls}" data-page="${page}" ${disabled}>${label}</button>`;
    };

    let buttonsHtml = button('<i data-lucide="chevron-left" size="16"></i>', adminCurrentPage - 1, { disabled: adminCurrentPage === 1 });
    for (let p = 1; p <= totalPages; p++) {
        buttonsHtml += button(String(p), p, { active: p === adminCurrentPage });
    }
    buttonsHtml += button('<i data-lucide="chevron-right" size="16"></i>', adminCurrentPage + 1, { disabled: adminCurrentPage === totalPages });

    el.innerHTML = `
        <div style="margin-right: auto; color: var(--text-muted); font-size: 14px;">${infoText}</div>
        ${buttonsHtml}
    `;

    el.querySelectorAll('button[data-page]').forEach(btn => {
        btn.addEventListener('click', () => {
            const p = Number(btn.getAttribute('data-page'));
            if (!Number.isFinite(p) || p < 1 || p > totalPages) return;
            adminCurrentPage = p;
            renderAdminPage();
        });
    });
}

async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
        const response = await fetch(`${ADMIN_API}/admin/products/${id}`, { method: 'DELETE' });
        const data = await response.json();
        if (data.success) {
            alert('Product deleted successfully');
            loadAdminProducts();
        } else {
            alert('Error deleting product');
        }
    } catch (err) {
        console.error(err);
    }
}

// ---------- Modal ----------

const modal = document.getElementById('productModal');
const closeBtn = document.getElementById('closeModalBtn');
const cancelBtn = document.getElementById('cancelModalBtn');
const form = document.getElementById('productForm');

document.getElementById('addProductBtn')?.addEventListener('click', () => {
    document.getElementById('modalTitle').innerText = 'Add New Product';
    form.reset();
    document.getElementById('productId').value = '';
    modal.style.display = 'flex';
});

function closeAndResetModal() {
    modal.style.display = 'none';
    form.reset();
}

closeBtn?.addEventListener('click', closeAndResetModal);
cancelBtn?.addEventListener('click', closeAndResetModal);

window.openEditModal = function(element) {
    const p = JSON.parse(element.getAttribute('data-product'));
    document.getElementById('modalTitle').innerText = 'Edit Product';
    document.getElementById('productId').value = p.product_id;
    document.getElementById('prodName').value = p.name;
    document.getElementById('prodCategory').value = p.category_id;
    document.getElementById('prodBrand').value = p.brand;
    document.getElementById('prodDesc').value = p.description || '';
    document.getElementById('prodImage').value = p.image_url || '';
    document.getElementById('prodStock').value = p.stock || 0;
    document.getElementById('prodWeight').value = p.weight || '';
    document.getElementById('prodPrice').value = p.price || '';
    modal.style.display = 'flex';
};

form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('productId').value;
    const payload = {
        name: document.getElementById('prodName').value,
        category_id: document.getElementById('prodCategory').value,
        brand: document.getElementById('prodBrand').value,
        description: document.getElementById('prodDesc').value,
        image_url: document.getElementById('prodImage').value,
        weight: document.getElementById('prodWeight').value,
        price: document.getElementById('prodPrice').value,
        stock: document.getElementById('prodStock').value
    };

    try {
        const method = id ? 'PUT' : 'POST';
        const url = id ? `${ADMIN_API}/admin/products/${id}` : `${ADMIN_API}/admin/products`;

        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (data.success) {
            alert(id ? 'Product updated successfully!' : 'Product added successfully!');
            closeAndResetModal();
            loadAdminProducts();
        } else {
            alert(data.message || 'Error saving product');
        }
    } catch (err) {
        console.error('Save error:', err);
        alert('Failed to save product');
    }
});

function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
