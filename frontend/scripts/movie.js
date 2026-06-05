let allMovies = [];
let searchQuery = "";
let selectedGenre = "";
let selectedYear = "";

document.addEventListener("DOMContentLoaded", () => {
    setupMovieSearch();
    setupMovieFilters();
    fetchMovies();
});

async function fetchMovies() {
    const moviesGrid = document.querySelector(".movies-grid");
    
    try {
        const response = await fetch('http://localhost:5243/api/movies', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (response.ok) {
            const movies = await response.json();
            allMovies = Array.isArray(movies) ? movies : [];
            populateFilterOptions();
            applyMovieFilters();
        } else {
            const errorText = await response.text();
            console.error("Не вдалося завантажити фільми:", errorText);
            moviesGrid.innerHTML = `<p class="status-error status-center">Помилка завантаження каталогу</p>`;
        }
    } catch (err) {
        console.error("Помилка з'єднання з бекендом:", err);
        moviesGrid.innerHTML = `<p class="status-error status-center">Сервер не доступний. Перевірте бекенд.</p>`;
    }
}

function setupMovieSearch() {
    const searchInput = document.querySelector(".search-box input");
    if (!searchInput) return;

    searchInput.addEventListener("input", (event) => {
        searchQuery = (event.target.value || "").trim().toLowerCase();
        applyMovieFilters();
    });
}

function setupMovieFilters() {
    const genreFilter = document.getElementById("genre-filter");
    const yearFilter = document.getElementById("year-filter");

    if (genreFilter) {
        genreFilter.addEventListener("change", (event) => {
            selectedGenre = (event.target.value || "").trim().toLowerCase();
            applyMovieFilters();
        });
    }

    if (yearFilter) {
        yearFilter.addEventListener("change", (event) => {
            selectedYear = String(event.target.value || "").trim();
            applyMovieFilters();
        });
    }
}

function populateFilterOptions() {
    const genreFilter = document.getElementById("genre-filter");
    const yearFilter = document.getElementById("year-filter");

    if (genreFilter) {
        const genres = [...new Set(allMovies.map((m) => (m.genre || "").trim()).filter(Boolean))]
            .sort((a, b) => a.localeCompare(b, "uk"));

        genreFilter.innerHTML = `<option value="">Усі жанри</option>`;
        genres.forEach((genre) => {
            const option = document.createElement("option");
            option.value = genre;
            option.textContent = genre;
            genreFilter.appendChild(option);
        });
    }

    if (yearFilter) {
        const years = [...new Set(allMovies.map((m) => m.release_year).filter(Boolean))]
            .map((year) => String(year))
            .sort((a, b) => Number(b) - Number(a));

        yearFilter.innerHTML = `<option value="">Усі роки</option>`;
        years.forEach((year) => {
            const option = document.createElement("option");
            option.value = year;
            option.textContent = year;
            yearFilter.appendChild(option);
        });
    }
}

function applyMovieFilters() {
    const filteredMovies = allMovies.filter((movie) => {
        const title = (movie.title || "").toLowerCase();
        const genre = (movie.genre || "").toLowerCase();
        const director = (movie.director || "").toLowerCase();
        const year = String(movie.release_year || "").toLowerCase();

        const matchesSearch = !searchQuery || (
            title.includes(searchQuery) ||
            genre.includes(searchQuery) ||
            director.includes(searchQuery) ||
            year.includes(searchQuery)
        );

        const matchesGenre = !selectedGenre || genre === selectedGenre;
        const matchesYear = !selectedYear || String(movie.release_year || "") === selectedYear;

        return matchesSearch && matchesGenre && matchesYear;
    });

    renderMovies(filteredMovies);
}

function renderMovies(movies) {
    const moviesGrid = document.querySelector(".movies-grid");
    moviesGrid.innerHTML = ""; 

    if (!movies || movies.length === 0) {
        moviesGrid.innerHTML = "<p>Наразі немає доступних фільмів для оренди.</p>";
        return;
    }

    movies.forEach(movie => {
        const poster = movie.poster_url && movie.poster_url.trim() !== "" 
            ? movie.poster_url 
            : "https://picsum.photos/250/350?random=" + movie.movie_id;
        
        const movieCard = document.createElement("div");
        movieCard.classList.add("movie-card");
        movieCard.onclick = () => openMovieDetailsModal(movie);

        movieCard.innerHTML = `
            <img src="${poster}" alt="${movie.title}">
            <h3>${movie.title}</h3>
        `;

        moviesGrid.appendChild(movieCard);
    });
}

// Перевіряє, чи є фільм в обраному користувача
async function isMovieInFavourites(movieId) {
    const userData = localStorage.getItem('user');
    if (!userData) return false;

    try {
        const user = JSON.parse(userData);
        const response = await fetch(`http://localhost:5243/api/favourites/${user.user_name}`);
        if (!response.ok) return false;

        const favouriteMovies = await response.json();
        return favouriteMovies.some(m => m.movie_id === parseInt(movieId));
    } catch (e) {
        console.error("Помилка перевірки обраного:", e);
        return false;
    }
}

// Оновлена функція модалки
async function openMovieDetailsModal(movie) {
    const modal = document.getElementById('movieDetailsModal');
    const modalContent = modal.querySelector('.modal-content');

    const poster = movie.poster_url && movie.poster_url.trim();
    const year = movie.release_year ? movie.release_year : "Невідомо";
    const duration = movie.duration ? `${movie.duration} хв.` : "";
    const genre = movie.genre ? movie.genre : "Невідомо";
    const director = movie.director ? movie.director : "Невідомо";
    const rent_price = movie.rent_price ? `${movie.rent_price} грн` : "— грн";
    const description = movie.description ? movie.description : "Опис відсутній.";
    
    const hasTrailer = movie.video_url && movie.video_url.trim() !== "";
    const trailerHtml = hasTrailer
    ? `<button onclick="openVideoPlayer('${movie.video_url}')" class="watch-trailer-btn">Переглянути трейлер</button>`
    : `<button class="watch-trailer-btn watch-trailer-btn-disabled" disabled>Трейлер відсутній</button>`;

    const isInFavourites = await isMovieInFavourites(movie.movie_id);

    let favouriteButtonHtml = "";
    if (isInFavourites) {
        favouriteButtonHtml = `<button id="modal-fav-btn" class="fav-button active modal-fav-btn" onclick="toggleFavouriteInModal(${movie.movie_id}, true)">Видалити з обраного </button>`;
    } else {
        favouriteButtonHtml = `<button id="modal-fav-btn" class="fav-button modal-fav-btn" onclick="toggleFavouriteInModal(${movie.movie_id}, false)">Додати в обране </button>`;
    }

    modalContent.innerHTML = `
        <span class="close-btn" onclick="closeModal('movieDetailsModal')">&times;</span>
        <div class="movie-details-content">
            <img src="${poster}" alt="${movie.title}" class="details-poster">
            <div class="details-text">
                <h2>${movie.title}</h2>
                <p class="details-meta"><strong>Рік:</strong> ${year}  </p>
                <p class="details-meta"> <strong>Тривалість:</strong> ${duration} </p>
                <p class="details-meta"><strong>Жанр:</strong> ${genre}</p>
                <p class="details-meta"><strong>Режисер:</strong> ${director}</p>
                <p class="details-description">${description}</p>
                
                <div class="modal-actions-vertical modal-actions-compact"> 
                    <button class="rent-button" onclick="handleRent(${movie.movie_id}, '${rent_price}')">Орендувати — ${rent_price}</button>
                    ${trailerHtml}
                    ${favouriteButtonHtml}
                </div>
            </div>
        </div>
    `;
    openModal('movieDetailsModal');
}

// Керує кліком по кнопці обраного прямо в модалці (без alert)
async function toggleFavouriteInModal(movieId, shouldRemove) {
    const favButton = document.getElementById('modal-fav-btn');
    
    if (shouldRemove) {
        if (typeof removeFromFavourites === 'function') {
            await removeFromFavourites(movieId);
            favButton.textContent = "Додати в обране ";
            favButton.setAttribute('onclick', `toggleFavouriteInModal(${movieId}, false)`);
        } else {
            showToast("Помилка: функція removeFromFavourites не знайдена.", true);
        }
    } else {
        if (typeof addToFavourites === 'function') {
            await addToFavourites(movieId);
            favButton.textContent = "Видалити з обраного";
            favButton.setAttribute('onclick', `toggleFavouriteInModal(${movieId}, true)`);
        } else {
            showToast("Помилка: функція addToFavourites не знайдена.", true);
        }
    }
}

function handleRent(movieId) {
    if (!localStorage.getItem('user')) {
        showToast("Для оренди фільмів необхідно авторизуватися!", true);
        closeModal('movieDetailsModal'); 
        openModal('loginModal'); 
    } else {
        showToast(`Запит на оренду фільму (ID: ${movieId}) надіслано!`);
        closeModal('movieDetailsModal'); 
    }
}

function openModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.add('modal-open');
}

function closeModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove('modal-open');
}