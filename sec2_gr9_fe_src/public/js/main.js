/**
 * main.js — global front-end helpers + Home page logic.
 *
 * Loaded on every HTML page so it can:
 *   - Define API_URL (the back-end web service base URL).
 *   - Provide the getQueryParam() helper used by other scripts.
 *   - On the Home page, fetch and render the Featured Products grid.
 */
// API base URL is injected by the front-end server via /config.js (see frontend-server.js).
// The fallback is only used if /config.js fails to load (e.g. opening the file directly).
const API_URL = window.API_BASE_URL || 'http://localhost:5001/api';

// Initial fetch
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('featuredGrid')) {
        fetchFeaturedProducts();
    }
});

async function fetchFeaturedProducts() {
    try {
        const response = await fetch(`${API_URL}/products?sort=rating&limit=4`);
        const products = await response.json();
        console.log('Fetched products:', products);
        const grid = document.getElementById('featuredGrid');

        if (!Array.isArray(products)) {
            console.error('API Error:', products.error || 'Unknown error');
            grid.innerHTML = `<div style="text-align: center; grid-column: span 4; padding: 40px; color: #E74C3C;">
                Error loading products: ${products.error || 'Server error'}
            </div>`;
            return;
        }
        
        if (products.length === 0) {
            grid.innerHTML = '<div style="text-align: center; grid-column: span 4; padding: 40px;">No products found.</div>';
            return;
        }

        grid.innerHTML = products.map(product => `
            <div class="product-card">
                <a href="product.html?id=${product.product_id}">
                    <div class="product-image">
                        <img src="${product.image_url}" alt="${product.name}">
                        ${product.rating >= 4.8 ? '<span class="badge badge-best">Best Seller</span>' : ''}
                    </div>
                </a>
                <div class="product-info">
                    <p class="product-cat">${product.brand}${product.category_name ? ' | ' + product.category_name : ''}</p>
                    <h3 class="product-name"><a href="product.html?id=${product.product_id}">${product.name}</a></h3>
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span class="product-price">฿${parseFloat(product.price).toLocaleString()}</span>
                        <div class="product-rating">
                            <i data-lucide="star" fill="#FFD700" size="14"></i>
                            <span>${product.rating}</span>
                            <span style="font-size: 11px; color: var(--gray-500); margin-left: 4px;">(${product.review_count})</span>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
        
        // Re-initialize icons for new elements
        if (window.lucide) {
            window.lucide.createIcons();
        }
    } catch (err) {
        console.error('Error fetching products:', err);
    }
}

// Helper to get query params
function getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
}
