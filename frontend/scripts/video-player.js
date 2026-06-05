/**
 * Глобальна функція для відкриття відеоплеєра в модальному вікні
 * @param {string} video_url - Посилання на відеофайл або YouTube трейлер
 */
function openVideoPlayer(video_url) {
    if (!video_url || video_url.trim() === "") {
        if (typeof showToast === 'function') {
            showToast("Відео для цього фільму відсутнє", true);
        } else {
            alert("Відео відсутнє");
        }
        return;
    }

    const modal = document.getElementById('videoPlayerModal');
    const container = document.getElementById('videoContainer');
    if (!modal || !container) return;

    container.innerHTML = ""; // Очищаємо старе відео
    video_url = video_url.trim();

    // Перевіряємо, чи це посилання на YouTube
    if (video_url.includes("youtube.com") || video_url.includes("youtu.be")) {
        const youtubeEmbedUrl = convertToYouTubeEmbed(video_url);
        container.innerHTML = `
            <iframe 
                src="${youtubeEmbedUrl}?autoplay=1" 
                class="video-frame" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowfullscreen>
            </iframe>`;
    } else {
        // Якщо це пряме посилання на mp4/webm файл
        container.innerHTML = `
            <video controls autoplay class="video-frame">
                <source src="${video_url}" type="video/mp4">
                Ваш браузер не підтримує вбудоване відео.
            </video>`;
    }

    modal.classList.add('modal-open');
}

/**
 * Функція для закриття плеєра (і зупинки звуку відео)
 */
function closeVideoModal() {
    const modal = document.getElementById('videoPlayerModal');
    const container = document.getElementById('videoContainer');
    if (modal) modal.classList.remove('modal-open');
    if (container) container.innerHTML = ""; // Повністю очищаємо iframe, щоб зупинити відтворення
}

/**
 * Допоміжна функція: перетворює звичайне посилання YouTube на embed-версію для iframe
 */
function convertToYouTubeEmbed(url) {
    let videoId = "";
    if (url.includes("youtu.be/")) {
        videoId = url.split("youtu.be/")[1].split(/[?#]/)[0];
    } else if (url.includes("v=")) {
        videoId = url.split("v=")[1].split(/[&#]/)[0];
    } else if (url.includes("embed/")) {
        videoId = url.split("embed/")[1].split(/[?#]/)[0];
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}` : url;
}

// Закриття модалки при кліку на фон поза плеєром
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('videoPlayerModal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeVideoModal();
            }
        });
    }
});