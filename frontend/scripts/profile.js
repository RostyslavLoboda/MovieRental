// Глобальний масив для зберігання ідентифікаторів таймерів, щоб вони не дублювалися
let timerIntervals = [];

window.addEventListener('DOMContentLoaded', async () => {
    const userData = localStorage.getItem('user');
    if (!userData) {
        window.location.href = 'login.html';
        return;
    }

    let user;
    try {
        user = JSON.parse(userData);
    } catch (error) {
        localStorage.removeItem('user');
        window.location.href = 'login.html';
        return;
    }

    // Виведення даних користувача
    if (document.getElementById('profile-name')) document.getElementById('profile-name').textContent = user.user_name;
    if (document.getElementById('profile-email')) document.getElementById('profile-email').textContent = `Електронна пошта: ${user.email}`;

    if (document.getElementById('logout-btn')) {
        document.getElementById('logout-btn').addEventListener('click', () => {
            localStorage.removeItem('user');
            window.location.href = 'index.html';
        });
    }

    // ==================== ОБРОБКА РЕЗУЛЬТАТУ ОПЛАТИ STRIPE ====================
    const urlParams = new URLSearchParams(window.location.search);
    const status = urlParams.get('status');
    const movieId = urlParams.get('movie_id');
    const amount = urlParams.get('amount');

    if (status === 'success' && movieId) {
        // Повідомляємо користувача про фіксацію платежу (якщо є функція показу Toast)
        if (typeof showToast === 'function') {
            showToast("Обробка та активація вашої оренди... ⏳", false);
        }

        try {
            console.log("Надсилаємо запит на активацію оренди для:", user.user_name, "Фільм ID:", movieId);

            // Викликаємо метод бекенду для збереження у Rentals та Transactions
            const response = await fetch('http://localhost:5243/api/rentals/confirm-stripe', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json' 
                },
                body: JSON.stringify({
                    user_name: user.user_name,
                    movie_id: parseInt(movieId),
                    amount: parseFloat(amount || 0)
                })
            });

            const data = await response.json();
            console.log("Відповідь бекенду при збереженні Stripe:", data);

            if (response.ok) {
                if (typeof showToast === 'function') {
                    showToast("Оплата успішна! Фільм додано до вашої колекції. 🎬🍿", false);
                }

                // ОЧИЩАЄМО URL-рядок від платіжних параметрів (?status=success...),
                // щоб при звичайному оновленні сторінки через F5 скрипт не дублював POST-запити!
                window.history.replaceState({}, document.title, window.location.pathname);
            } else {
                throw new Error(data.message || "Не вдалося зберегти оренду в базі даних.");
            }
        } catch (error) {
            console.error("Помилка під час фіксації транзакції Stripe:", error);
            if (typeof showToast === 'function') {
                showToast(`Помилка активації: ${error.message}`, true);
            }
        }
    } else if (status === 'cancel') {
        if (typeof showToast === 'function') {
            showToast("Оплату через Stripe було скасовано.", true);
        }
        window.history.replaceState({}, document.title, window.location.pathname);
    }
    // =========================================================================

    // Завантажуємо обидва блоки даних при старті
    loadActiveRentals(user.user_name);
    if (typeof loadFavouriteMovies === 'function') {
        loadFavouriteMovies(user.user_name);
    }
});


/**
 * Завантажує активні оренди та запускає живі таймери
 */
async function loadActiveRentals(user_name) {
    const rentalsGrid = document.getElementById("rentals-grid");
    if (!rentalsGrid) return;

    // Очищаємо попередні таймери перед перезавантаженням
    timerIntervals.forEach(clearInterval);
    timerIntervals = [];

    try {
        const response = await fetch(`http://localhost:5243/api/rentals/active/${user_name}`);
        if (!response.ok) throw new Error("Помилка завантаження оренд");

        const rentedMovies = await response.json();
        rentalsGrid.innerHTML = "";

        if (rentedMovies.length === 0) {
            rentalsGrid.innerHTML = `<p class="status-muted status-full status-center">У вас немає активних оренд на даний момент. 🍿</p>`;
            return;
        }

        rentedMovies.forEach(item => {
            const movieCard = document.createElement("div");
            movieCard.className = "movie-card rented-card";

            const poster = item.poster_url && item.poster_url.trim() !== "" 
                ? item.poster_url 
                : "https://picsum.photos/250/350?random=" + item.movie_id;

            // Унікальний ID для спану з таймером
            const timerId = `timer-${item.rental_id}`;

            movieCard.innerHTML = `
                <img src="${poster}" alt="${item.title}">
                <div class="movie-info movie-info-compact">
                    <h3 class="movie-title">${item.title}</h3>
                    <p class="rental-timer-label">
                         Залишилось: <span id="${timerId}">Обчислення...</span>
                    </p>
                </div>
                <div class="movie-actions movie-actions-compact">
                    <button class="watch-btn watch-btn-rented">
                        Дивитися фільм
                    </button>
                </div>
            `;

            const watchBtn = movieCard.querySelector(".watch-btn");
            if (watchBtn) {
                watchBtn.addEventListener("click", () => {
                    if (typeof openVideoPlayer === 'function') {
                        openVideoPlayer(item.video_url || '');
                    } else {
                        console.error("Скрипт відеоплеєра (video-player.js) не знайдено на сторінці.");
                    }
                });
            }

            rentalsGrid.appendChild(movieCard);

            // ЗАПУСКАЄМО ТАЙМЕР ДЛЯ ЦІЄЇ КАРТКИ
            startCountdown(timerId, item.expires_at, movieCard);
        });

    } catch (error) {
        console.error(error);
        rentalsGrid.innerHTML = `<p class="status-error status-full status-center">Не вдалося завантажити список оренд.</p>`;
    }
}

// Робимо функцію доступною для інших скриптів (наприклад, для каталогу чи обробника оренди)
window.loadActiveRentals = loadActiveRentals;

/**
 * Функція живого відліку часу
 */
function startCountdown(elementId, expires_at, cardElement) {
    const timerElement = document.getElementById(elementId);
    if (!timerElement) return;

    const endTime = new Date(expires_at).getTime();

    function updateTimer() {
        const now = new Date().getTime();
        const distance = endTime - now;

        if (distance <= 0) {
            clearInterval(intervalId);
            timerElement.textContent = "Час оренди вичерпано ❌";
            timerElement.classList.add("timer-expired");
            
            const watchBtn = cardElement.querySelector(".watch-btn");
            if (watchBtn) {
                watchBtn.classList.add("watch-btn-expired");
                watchBtn.textContent = "Оренда завершена";
            }
            return;
        }

        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);

        let timeLeftText = "";
        if (days > 0) timeLeftText += `${days}д `;
        
        const hStr = hours < 10 ? "0" + hours : hours;
        const mStr = minutes < 10 ? "0" + minutes : minutes;
        const sStr = seconds < 10 ? "0" + seconds : seconds;

        timeLeftText += `${hStr}:${mStr}:${sStr}`;
        timerElement.textContent = timeLeftText;
    }

    updateTimer();
    const intervalId = setInterval(updateTimer, 1000);
    timerIntervals.push(intervalId);
}