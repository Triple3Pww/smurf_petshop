/**
 * auth.js — Sign-up / Log-in form handling + header auth state.
 *
 *   - signupForm  → POST /api/signup
 *   - loginForm   → POST /api/login (admin) or /api/user/login (customer)
 *   - On every page, updateHeaderAuth() swaps the Sign Up button to a
 *     username/logout chip and hides the "Log In" link when a user is logged in.
 */
document.addEventListener('DOMContentLoaded', () => {
    const signupForm = document.getElementById('signupForm');
    
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            try {
                const response = await fetch(`${API_URL}/signup`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, email, password })
                });
                const data = await response.json();

                if (data.success) {
                    alert('Registration successful! Welcome, ' + username);
                    localStorage.setItem('user', JSON.stringify(data.user));
                    window.location.href = 'index.html';
                } else {
                    alert(data.message || 'Registration failed');
                }
            } catch (err) {
                console.error('Signup error:', err);
                alert('An error occurred during registration.');
            }
        });
    }

    const loginForm = document.getElementById('loginForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('loginUsername').value;
            const password = document.getElementById('loginPassword').value;
            const roleEl = document.querySelector('input[name="role"]:checked');
            const role = roleEl ? roleEl.value : 'customer';

            try {
                const endpoint = role === 'admin' ? `${API_URL}/login` : `${API_URL}/user/login`;
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                const data = await response.json();

                if (data.success) {
                    if (role === 'admin') {
                        localStorage.setItem('adminUser', JSON.stringify(data.user));
                        window.location.href = 'admin-dashboard.html';
                    } else {
                        alert('Login successful! Welcome back, ' + username);
                        localStorage.setItem('user', JSON.stringify(data.user));
                        window.location.href = 'index.html';
                    }
                } else {
                    alert(data.message || 'Login failed');
                }
            } catch (err) {
                console.error('Login error:', err);
                alert('An error occurred during login.');
            }
        });
    }

    // Initialize header auth UI
    updateHeaderAuth();
});

function updateHeaderAuth() {
    const user = JSON.parse(localStorage.getItem('user'));
    const signupBtn = document.getElementById('signupBtn');
    const loginLink = document.getElementById('loginLink');

    if (signupBtn) {
        if (user) {
            // Change to Profile/Logout if logged in
            signupBtn.innerHTML = `<i data-lucide="user" size="16"></i> ${user.username}`;
            signupBtn.classList.remove('btn-primary');
            signupBtn.style.background = 'var(--gray-100)';
            signupBtn.style.color = 'var(--text-main)';
            signupBtn.onclick = () => {
                if (confirm('Logout?')) {
                    localStorage.removeItem('user');
                    window.location.reload();
                }
            };
        } else {
            // Link to signup page
            signupBtn.onclick = () => window.location.href = 'signup.html';
        }
    }

    // Hide the "Log In" link when the user is already logged in
    if (loginLink) {
        loginLink.style.display = user ? 'none' : '';
    }

    if (window.lucide) lucide.createIcons();
}
