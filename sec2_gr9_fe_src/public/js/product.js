/**
 * product.js — Product Detail page logic.
 *
 *   - Reads ?id=<product_id> from the URL.
 *   - Fetches /api/products/:id for full details + image gallery.
 *   - Fetches /api/products?category_id=... for "You may also like" recommendations.
 */
document.addEventListener('DOMContentLoaded', () => {
    const productId = getQueryParam('id');
    if (productId) {
        fetchProductDetails(productId);
    }
});

async function fetchProductDetails(id) {
    try {
        const response = await fetch(`${API_URL}/products/${id}`);
        const product = await response.json();
        
        // Update texts
        document.title = `${product.name} | SMURF Pet Shop`;
        document.getElementById('breadcrumbName').innerText = product.name;
        document.getElementById('breadcrumbPet').innerText = product.pet_type;
        document.getElementById('breadcrumbCat').innerText = product.category_name;
        document.getElementById('productNameTitle').innerText = product.name;
        document.getElementById('productBrandLabel').innerText = product.brand;
        document.getElementById('productDescription').innerText = product.description;
        document.getElementById('productRatingVal').innerText = `${product.rating} (${product.review_count} reviews)`;

        // Images
        if (product.images && product.images.length > 0) {
            const mainImg = product.images.find(img => img.is_main) || product.images[0];
            document.getElementById('mainProductImage').src = mainImg.image_url;
            
            // Thumbnails
            const thumbContainer = document.querySelector('.thumbnail-stack');
            if (thumbContainer) {
                thumbContainer.innerHTML = product.images.map(img => `
                    <div class="thumb-item" onclick="updateMainImage('${img.image_url}')">
                        <img src="${img.image_url}" width="100%" alt="Thumb">
                    </div>
                `).join('');
            }
        }

        // Weight display
        const weightContainer = document.getElementById('weightContainer');
        if (product.weight) {
            weightContainer.innerHTML = `
                <div class="weight-option active" style="cursor: default;">
                    ${product.weight}
                </div>
            `;
        }
        
        // Initialize price
        updatePrice(product.price);

        // Recommendations
        fetchRecommendations(product.category_id, product.product_id);

    } catch (err) {
        console.error('Error fetching product details:', err);
    }
}

function updateMainImage(url) {
    document.getElementById('mainProductImage').src = url;
}

function updatePrice(price, element) {
    document.getElementById('currentPrice').innerText = `฿${parseFloat(price).toLocaleString()}`;
    
    if (element) {
        document.querySelectorAll('.weight-option').forEach(opt => opt.classList.remove('active'));
        element.classList.add('active');
    }
}

async function fetchRecommendations(categoryId, excludeId) {
    try {
        const response = await fetch(`${API_URL}/products?category_id=${encodeURIComponent(categoryId)}`);
        const products = await response.json();
        const grid = document.getElementById('recommendationGrid');
        
        const filtered = products.filter(p => p.product_id != excludeId).slice(0, 4);
        
        if (filtered.length === 0) {
            grid.innerHTML = '<p>No similar products found.</p>';
            return;
        }

        grid.innerHTML = filtered.map(product => `
            <div class="product-card">
                <a href="product.html?id=${product.product_id}">
                    <div class="product-image">
                        <img src="${product.image_url}" alt="${product.name}">
                    </div>
                </a>
                <div class="product-info">
                    <p class="product-cat">${product.brand}</p>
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
        
        if (window.lucide) window.lucide.createIcons();
    } catch (err) {
        console.error('Error fetching recommendations:', err);
    }
}
