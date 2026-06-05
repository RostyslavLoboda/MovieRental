const API_URL = "http://localhost:5243/api/auth";

// Елементи кроків та форм
const stepEmailDiv = document.getElementById("step-email");
const stepResetDiv = document.getElementById("step-reset");
const formForgot = document.getElementById("form-forgot");
const formReset = document.getElementById("form-reset");

// Кнопки та інпути
const emailInput = document.getElementById("forgot-email");
const codeInput = document.getElementById("reset-code");
const passwordInput = document.getElementById("reset-password");
const btnSendCode = document.getElementById("btn-send-code");
const btnChangePassword = document.getElementById("btn-change-password");

// Статусбокс
const statusBox = document.getElementById("status-box");

/**
 * Функція відображення статусних повідомлень (успіх/помилка)
 */
function showMessage(text, isError = false) {
    statusBox.textContent = text;
    statusBox.style.display = "block";
    if (isError) {
        statusBox.className = "status-message status-error";
    } else {
        statusBox.className = "status-message status-success";
    }
}

function hideMessage() {
    statusBox.style.display = "none";
}

// ================= ОБРОБКА КРОКУ 1 (ЗАПИТ КОДУ) =================
formForgot.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideMessage();
    
    const email = emailInput.value.trim();
    if (!email) return;

    btnSendCode.disabled = true;
    btnSendCode.textContent = "Надсилання...";

    try {
        const response = await fetch(`${API_URL}/forgot-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email })
        });

        // Безпечно дістаємо дані: спочатку читаємо як текст, щоб уникнути падіння парсера
        const textData = await response.text();
        let data = {};
        try { data = JSON.parse(textData); } catch (e) { data.message = textData; }

        if (response.ok) {
            // Тепер бекенд повертає структурований JSON { message: "..." }
            showMessage(data.message || "Код надіслано на пошту!", false);
            
            // Перемикаємо кроки форми: ховаємо перший, показуємо другий
            stepEmailDiv.classList.add("hidden");
            stepResetDiv.classList.remove("hidden");
        } else {
            // Виводимо чітке повідомлення з бекенду (наприклад: "Користувача з таким Email не знайдено.")
            showMessage(data.message || "Помилка при запиті коду.", true);
            btnSendCode.disabled = false;
            btnSendCode.textContent = "Надіслати код підтвердження";
        }
    } catch (error) {
        console.error("Error:", error);
        showMessage("Не вдалося зв'язатися з сервером.", true);
        btnSendCode.disabled = false;
        btnSendCode.textContent = "Надіслати код підтвердження";
    }
});

// ================= ОБРОБКА КРОКУ 2 (СКИДАННЯ ПАРОЛЯ) =================
formReset.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideMessage();

    const email = emailInput.value.trim(); // Використовуємо email з першого кроку
    const code = codeInput.value.trim();
    const newPassword = passwordInput.value.trim();

    if (!code || !newPassword) return;

    btnChangePassword.disabled = true;
    btnChangePassword.textContent = "Оновлення пароля... ";

    try {
        const response = await fetch(`${API_URL}/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: email,
                code: code,
                newPassword: newPassword
            })
        });

        const textData = await response.text();
        let data = {};
        try { data = JSON.parse(textData); } catch (e) { data.message = textData; }

        if (response.ok) {
            showMessage("Пароль успішно змінено! Перенаправлення на сторінку входу... ", false);
            formReset.reset();
            
            // Затримка 2.5 секунди перед редіректом, щоб користувач встиг прочитати текст
            setTimeout(() => {
                // Якщо у тебе вікно входу реалізовано через головну сторінку з модалкою (index.html), 
                // можна змінити на window.location.href = "index.html?openLogin=true";
                window.location.href = "index.html";
            }, 2500);
        } else {
            // Показуємо помилки валідації коду або протермінованого часу (15 хв)
            showMessage(data.message || "Невірний код або помилка при зміні пароля.", true);
            btnChangePassword.disabled = false;
            btnChangePassword.textContent = "Змінити пароль";
        }
    } catch (error) {
        console.error("Error:", error);
        showMessage("Не вдалося зв'язатися з сервером.", true);
        btnChangePassword.disabled = false;
        btnChangePassword.textContent = "Змінити пароль";
    }
});