const API_MOVIES = 'http://localhost:5243/api/movies';

const POSTER_ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const VIDEO_ACCEPT = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];

document.addEventListener('DOMContentLoaded', () => {
    const openBtn = document.getElementById('upload-movie-btn');
    const modal = document.getElementById('uploadMovieModal');
    const form = document.getElementById('upload-movie-form');
    const closeBtn = document.getElementById('upload-movie-close');

    openBtn?.addEventListener('click', () => openUploadMovieModal());
    closeBtn?.addEventListener('click', () => closeUploadMovieModal());

    modal?.addEventListener('click', (e) => {
        if (e.target === modal) closeUploadMovieModal();
    });

    form?.addEventListener('submit', handleUploadMovieSubmit);
});

function openUploadMovieModal() {
    const modal = document.getElementById('uploadMovieModal');
    const form = document.getElementById('upload-movie-form');
    if (!modal) return;

    form?.reset();
    modal.classList.add('modal-open');
}

function closeUploadMovieModal() {
    document.getElementById('uploadMovieModal')?.classList.remove('modal-open');
}

async function handleUploadMovieSubmit(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('upload-movie-submit');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Завантаження...';
    }

    const title = document.getElementById('upload-title').value.trim();
    const posterInput = document.getElementById('upload-poster');
    const videoInput = document.getElementById('upload-video');
    const posterFile = posterInput?.files?.[0];
    const videoFile = videoInput?.files?.[0];

    if (!title) {
        showUploadToast("Вкажіть назву фільму.", true);
        resetSubmitButton(submitBtn);
        return;
    }

    if (!posterFile) {
        showUploadToast("Оберіть файл постера.", true);
        resetSubmitButton(submitBtn);
        return;
    }

    if (!videoFile) {
        showUploadToast("Оберіть файл відео.", true);
        resetSubmitButton(submitBtn);
        return;
    }

    if (!POSTER_ACCEPT.includes(posterFile.type)) {
        showUploadToast("Постер: дозволені JPEG, PNG, WebP, GIF.", true);
        resetSubmitButton(submitBtn);
        return;
    }

    if (!VIDEO_ACCEPT.includes(videoFile.type)) {
        showUploadToast("Відео: дозволені MP4, WebM, OGG, MOV.", true);
        resetSubmitButton(submitBtn);
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('poster', posterFile);
    formData.append('video', videoFile);

    appendOptionalField(formData, 'genre', document.getElementById('upload-genre').value);
    appendOptionalField(formData, 'director', document.getElementById('upload-director').value);
    appendOptionalField(formData, 'description', document.getElementById('upload-description').value);
    appendOptionalNumber(formData, 'release_year', document.getElementById('upload-year').value);
    appendOptionalNumber(formData, 'duration', document.getElementById('upload-duration').value);
    appendOptionalNumber(formData, 'rent_price', document.getElementById('upload-price').value);

    try {
        const response = await fetch(API_MOVIES, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorText = await response.text();
            showUploadToast(errorText || 'Не вдалося додати фільм.', true);
            resetSubmitButton(submitBtn);
            return;
        }

        showUploadToast('Фільм успішно додано!');
        closeUploadMovieModal();

        if (typeof window.loadAdminMoviesTable === 'function') {
            await window.loadAdminMoviesTable();
        }
    } catch (error) {
        showUploadToast("Помилка з'єднання з сервером.", true);
    } finally {
        resetSubmitButton(submitBtn);
    }
}

function appendOptionalField(formData, key, value) {
    const trimmed = (value || '').trim();
    if (trimmed) formData.append(key, trimmed);
}

function appendOptionalNumber(formData, key, value) {
    if (value === null || value === undefined || String(value).trim() === '') return;
    const num = Number(value);
    if (!Number.isNaN(num)) formData.append(key, String(num));
}

function resetSubmitButton(button) {
    if (!button) return;
    button.disabled = false;
    button.textContent = 'Зберегти фільм';
}

function showUploadToast(message, isError = false) {
    if (typeof showToast === 'function') {
        showToast(message, isError);
        return;
    }

    const toast = document.createElement('div');
    toast.textContent = message;
    toast.className = `toast toast-bottom-center ${isError ? 'toast-error' : 'toast-success'}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('toast-hidden'), 2500);
    setTimeout(() => toast.remove(), 3000);
}
