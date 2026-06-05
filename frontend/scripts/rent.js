async function handleRent(movie_id, rent_price) {
    const userData = localStorage.getItem('user');
    if (!userData) {
        if (typeof showToast === 'function') showToast("Для оренди фільмів необхідно авторизуватися!", true);
        const movieModal = document.getElementById('movieDetailsModal');
        const loginModal = document.getElementById('loginModal');
        if (movieModal) movieModal.style.display = 'none';
        if (loginModal) loginModal.style.display = 'flex';
        return;
    }

    const user = JSON.parse(userData);
    
    // Перетворення ціни
    const cleanPrice = typeof rent_price === 'string' ? parseInt(rent_price.replace(/[^0-9]/g, '')) : rent_price;
    const finalPrice = isNaN(cleanPrice) || cleanPrice <= 0 ? 150 : cleanPrice;

    // Блокування кнопок
    const rentButtons = document.querySelectorAll(`button[onclick*="handleRent(${movie_id}"]`);
    rentButtons.forEach(btn => {
        btn.disabled = true;
        btn.textContent = "Перенаправлення на Stripe... 💳";
    });

    try {
        console.log("1. Відправка запиту на Stripe сесію для фільму ID:", movie_id);

        // Викликаємо наш новий Stripe ендпоінт
        const response = await fetch('http://localhost:5243/api/rentals/prepare-stripe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_name: user.user_name,
                movie_id: parseInt(movie_id),
                amount: finalPrice
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            const errorMessage = errorData?.message || "Не вдалося підготувати платіж через Stripe.";
            throw new Error(errorMessage);
        }

        const data = await response.json();
        console.log("2. Отримано лінк на оплату від Stripe:", data.checkoutUrl);

        // Просто перенаправляємо користувача за отриманим посиланням на офіційний сайт Stripe
        window.location.href = data.checkoutUrl;

    } catch (error) {
        console.error("КРИТИЧНА ПОМИЛКА В STRIPE INTEGRATION:", error);
        if (typeof showToast === 'function') showToast(error.message, true);
        
        rentButtons.forEach(btn => {
            btn.disabled = false;
            btn.textContent = `Орендувати — ${finalPrice} грн`;
        });
    }
}