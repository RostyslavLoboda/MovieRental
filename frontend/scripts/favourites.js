/**
 * Універсальна функція для додавання фільму до обраного
 * @param {number} movieId - Ідентифікатор фільму з бази даних
 */
async function addToFavourites(movieId) {
    const userData = localStorage.getItem('user');
    
    if (!userData) {
        if (typeof showToast === 'function') {
            showToast("Будь ласка, авторизуйтесь, щоб додавати фільми в обране.", true);
        } else {
            alert("Будь ласка, авторизуйтесь, щоб додавати фільми в обране.");
        }
        window.location.href = 'login.html';
        return;
    }

    let user;
    try {
        user = JSON.parse(userData);
    } catch (e) {
        localStorage.removeItem('user');
        window.location.href = 'login.html';
        return;
    }

    try {
        const response = await fetch('http://localhost:5243/api/favourites/add', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                user_name: user.user_name,
                movie_id: parseInt(movieId) // ВИПРАВЛЕНО: тепер використовується правильне ім'я аргументу movieId
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            showToast(errorText || "Не вдалося додати фільм до обраного.", true);
            return;
        }

        showToast("Фільм успішно додано до обраного!");

        if (typeof loadFavouriteMovies === 'function') {
            loadFavouriteMovies(user.user_name);
        }

    } catch (error) {
        console.error("Помилка при додаванні в обране:", error);
        showToast("Сервер не відповідає. Спробуйте пізніше.", true);
    }
}

/**
 * Універсальна функція для видалення фільму з обраного
 * @param {number} movie_id - Ідентифікатор фільму
 */
async function removeFromFavourites(movie_id) {
    const userData = localStorage.getItem('user');
    if (!userData) return;
    const user = JSON.parse(userData);

    try {
        const response = await fetch(`http://localhost:5243/api/favourites/${user.user_name}/${movie_id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            console.error("Не вдалося видалити з обраного в базі.");
            return;
        }
        
        // Перезавантажуємо сітку обраних фільмів у профілі, якщо функція рендерингу присутня на сторінці
        if (typeof loadFavouriteMovies === 'function') {
            loadFavouriteMovies(user.user_name); 
        }
    } catch (error) {
        console.error("Помилка при автоматичному видаленні з обраного:", error);
    }
}

// Допоміжна функція авто-відображення тостів, якщо глобального плагіну немає на сторінці
if (typeof showToast !== 'function') {
    window.showToast = function(message, isError = false) {
        let toastContainer = document.getElementById('toast-container');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.id = 'toast-container';
            toastContainer.className = 'toast-container';
            document.body.appendChild(toastContainer);
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-stack ${isError ? 'toast-error' : 'toast-success'} toast-hidden`;
        toast.textContent = message;
        
        toastContainer.appendChild(toast);
        setTimeout(() => toast.classList.remove('toast-hidden'), 10);

        // Автоматично видаляємо через 3 секунди без кліків користувача
        setTimeout(() => {
            toast.classList.add('toast-hidden');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    };
}