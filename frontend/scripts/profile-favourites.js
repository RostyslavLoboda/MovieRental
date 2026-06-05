/**
 * Функція для відображення карток обраного в профілі з двома вертикальними кнопками
 * @param {string} user_name - Нікнейм користувача
 */
async function loadFavouriteMovies(user_name) {
    const favouritesGrid = document.getElementById("favourites-grid");
    if (!favouritesGrid) return; 

    try {
        const response = await fetch(`http://localhost:5243/api/favourites/${user_name}`);
        if (!response.ok) throw new Error("Помилка завантаження обраного з сервера");

        const movies = await response.json();
        favouritesGrid.innerHTML = ""; 

        if (movies.length === 0) {
            favouritesGrid.innerHTML = `<p class="status-muted status-full status-center">Ваш список обраного порожній.</p>`;
            return;
        }

        movies.forEach(movie => {
            const movieCard = document.createElement("div");
            movieCard.className = "movie-card";
            
            // Перевірка наявності постера, інакше динамічна заглушка
            const poster = movie.poster_url && movie.poster_url.trim() !== "" 
                ? movie.poster_url 
                : "https://picsum.photos/250/350?random=" + movie.movie_id;

            // Форматування ціни оренди
            const rentPriceText = movie.rent_price ? `${movie.rent_price} грн` : "— грн";

            movieCard.innerHTML = `
                <img src="${poster}" alt="${movie.title}">
                <div class="movie-info movie-info-compact">
                    <h3 class="movie-title">${movie.title}</h3>
                    <p class="movie-meta-year">Рік: ${movie.release_year || '—'}</p>
                </div>
                
                <div class="movie-actions movie-actions-column movie-actions-compact">
                    <button class="rent-button rent-button-compact" onclick="handleRent(${movie.movie_id}, ${movie.rent_price})">
                        Орендувати — ${rentPriceText}
                    </button>
                    <button class="remove-btn remove-btn-compact" onclick="removeFromFavourites(${movie.movie_id})">
                        Видалити з обраного
                    </button>
                </div>
            `;
            favouritesGrid.appendChild(movieCard);
        });
    } catch (error) {
        console.error("Помилка завантаження фільмів у профілі:", error);
        favouritesGrid.innerHTML = `<p class="status-error status-full status-center">Не вдалося завантажити обрані фільми.</p>`;
    }
}
