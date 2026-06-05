(function checkAdminAccess() {
    const rawUser = localStorage.getItem('user');
    if (!rawUser) {
        window.location.href = 'index.html';
        return;
    }

    try {
        const user = JSON.parse(rawUser);
        if ((user.role || '').toLowerCase() !== 'admin') {
            window.location.href = 'index.html';
        }
    } catch (e) {
        localStorage.removeItem('user');
        window.location.href = 'index.html';
    }
})();

document.getElementById('admin-logout-btn')?.addEventListener('click', () => {
    localStorage.removeItem('user');
    window.location.href = 'index.html';
});

document.addEventListener('DOMContentLoaded', () => {
    loadAdminMoviesTable();
    loadAdminRentalsTable();
    loadAdminTransactionsTable();
});

window.loadAdminMoviesTable = loadAdminMoviesTable;

async function loadAdminMoviesTable() {
    const tableBody = document.getElementById('admin-movies-body');
    if (!tableBody) return;

    try {
        const response = await fetch('http://localhost:5243/api/movies', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
            const errorText = await response.text();
            tableBody.innerHTML = `<tr><td colspan="7" class="status-error status-center">Не вдалося завантажити фільми: ${errorText || 'невідома помилка'}</td></tr>`;
            return;
        }

        const movies = await response.json();
        if (!Array.isArray(movies) || movies.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="7" class="status-muted status-center">У таблиці Movies поки немає записів.</td></tr>`;
            return;
        }

        tableBody.innerHTML = movies.map((movie) => `
            <tr>
                <td>${escapeHtml(movie.title ?? '—')}</td>
                <td>${escapeHtml(movie.genre ?? '—')}</td>
                <td>${movie.release_year ?? '—'}</td>
                <td>${escapeHtml(movie.director ?? '—')}</td>
                <td>${movie.duration ?? '—'}</td>
                <td>${movie.rent_price ?? '—'}</td>
            </tr>
        `).join('');
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="7" class="status-error status-center">Помилка з'єднання з сервером.</td></tr>`;
    }
}

async function loadAdminRentalsTable() {
    const tableBody = document.getElementById('admin-rentals-body');
    if (!tableBody) return;

    try {
        const response = await fetch('http://localhost:5243/api/rentals', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
            const errorText = await response.text();
            tableBody.innerHTML = `<tr><td colspan="5" class="status-error status-center">Не вдалося завантажити Rentals: ${errorText || 'невідома помилка'}</td></tr>`;
            return;
        }

        const rentals = await response.json();
        if (!Array.isArray(rentals) || rentals.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" class="status-muted status-center">У таблиці Rentals поки немає записів.</td></tr>`;
            return;
        }

        tableBody.innerHTML = rentals.map((rental) => `
            <tr>
                <td>${rental.rental_id ?? '—'}</td>
                <td>${escapeHtml(rental.user_name ?? '—')}</td>
                <td>${rental.movie_id ?? '—'}</td>
                <td>${formatDateTime(rental.rental_at)}</td>
                <td>${formatDateTime(rental.expires_at)}</td>
            </tr>
        `).join('');
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="5" class="status-error status-center">Помилка з'єднання з сервером.</td></tr>`;
    }
}

async function loadAdminTransactionsTable() {
    const tableBody = document.getElementById('admin-transactions-body');
    if (!tableBody) return;

    try {
        const response = await fetch('http://localhost:5243/api/rentals/transactions', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
            const errorText = await response.text();
            tableBody.innerHTML = `<tr><td colspan="4" class="status-error status-center">Не вдалося завантажити Transactions: ${errorText || 'невідома помилка'}</td></tr>`;
            return;
        }

        const transactions = await response.json();
        if (!Array.isArray(transactions) || transactions.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="4" class="status-muted status-center">У таблиці Transactions поки немає записів.</td></tr>`;
            return;
        }

        tableBody.innerHTML = transactions.map((transaction) => `
            <tr>
                <td>${transaction.transaction_id ?? '—'}</td>
                <td>${transaction.rental_id ?? '—'}</td>
                <td>${transaction.amount ?? '—'}</td>
                <td>${formatDateTime(transaction.paid_at)}</td>
            </tr>
        `).join('');
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="4" class="status-error status-center">Помилка з'єднання з сервером.</td></tr>`;
    }
}

function formatDateTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return escapeHtml(value);
    return date.toLocaleString('uk-UA');
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
