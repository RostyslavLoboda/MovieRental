// Функція для реєстрації
async function handleRegister(event) {
    event.preventDefault();

    const userData = {
        user_name: document.getElementById('reg-username').value,
        email: document.getElementById('reg-email').value,
        password_hash: document.getElementById('reg-password').value
    };

    try {
        const response = await fetch('http://localhost:5243/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });

        console.log("Відправка даних реєстрації:", userData);

        if (response.ok) {
            const data = await response.json();
            // show small on-screen message
            showToast('успішно зареєстровано');
            // save basic user info and redirect to profile
            localStorage.setItem('user', JSON.stringify(data));
            setTimeout(() => { window.location.href = 'profile.html'; }, 900);
        } else {
            const errorText = await response.text();
            console.error("Сервер повернув помилку:", errorText);
            showToast("Помилка: " + errorText, true);
        }
    } catch (err) {
        showToast("Сервер бекенду не доступний. Перевірте, чи запущений проєкт у Visual Studio.", true);
    }
}

// Функція для авторизації
async function handleLogin(event) {
    event.preventDefault();

    const identifierValue = document.getElementById('login-email').value.trim();
    const loginData = {
        email: identifierValue.includes('@') ? identifierValue : "",
        user_name: identifierValue.includes('@') ? "" : identifierValue,
        password_hash: document.getElementById('login-password').value
    };

    try {
        const response = await fetch('http://localhost:5243/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(loginData)
        });

        if (response.ok) {
            const data = await response.json();
            localStorage.setItem('user', JSON.stringify(data)); // зберігаємо дані сесії
            showToast('Вхід виконано!');
            const userRole = (data.role || "").toLowerCase();
            const redirectPage = userRole === 'admin' ? 'admin.html' : 'profile.html';
            setTimeout(() => { window.location.href = redirectPage; }, 600);
        } else {
            const err = await response.text();
            showToast(err || "Невірний ім'я користувача або пароль", true);
        }
    } catch (err) {
        showToast("Помилка з'єднання з сервером", true);
    }
}

// small toast message shown on screen
function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.className = `toast toast-bottom-center ${isError ? 'toast-error' : 'toast-dark'}`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.classList.add('toast-hidden'); }, isError ? 3000 : 1200);
    setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, isError ? 3400 : 1700);
}

// Глобальні допоміжні функції для модальних вікон
function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('modal-open');
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('modal-open');
}
function switchModal(closeId, openId) { closeModal(closeId); openModal(openId); }
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) { event.target.classList.remove('modal-open'); }
}