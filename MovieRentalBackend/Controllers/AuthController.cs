using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MovieRentalBackend.Models;
using MovieRentalBackend.Services;
using System.Collections.Concurrent;
using System;
using System.Text.Json.Serialization; // Обов'язково додаємо для маппінгу JSON-полів
using System.Threading.Tasks;

namespace MovieRentalBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [AllowAnonymous]
    public class AuthController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IEmailService _emailService;
        
        // Статичний безпечний словник у пам'яті для збереження тимчасових кодів (Email -> (Код, Час експірації))
        private static readonly ConcurrentDictionary<string, (string Code, DateTime ExpiresAt)> _resetCodes = new();

        // Впроваджуємо контекст бази даних та сервіс пошти через конструктор (Dependency Injection)
        public AuthController(ApplicationDbContext context, IEmailService emailService)
        {
            _context = context;
            _emailService = emailService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register(UserDto request)
        {
            if (string.IsNullOrWhiteSpace(request.email) || string.IsNullOrWhiteSpace(request.password_hash) || string.IsNullOrWhiteSpace(request.user_name))
                return BadRequest(new { message = "Заповніть усі поля." });

            try
            {
                // 1. Перевірка через Entity Framework, чи є вже такий користувач (email або ім'я)
                var emailExists = await _context.Users.AnyAsync(u => u.email.ToLower() == request.email.ToLower());
                if (emailExists) return BadRequest(new { message = "Користувач з таким email вже існує." });

                var nameExists = await _context.Users.AnyAsync(u => u.user_name.ToLower() == request.user_name.ToLower());
                if (nameExists) return BadRequest(new { message = "Користувач з таким іменем вже існує." });

                // 2. Хешування пароля
                var hashedPassword = BCrypt.Net.BCrypt.HashPassword(request.password_hash);

                // 3. Створення нового об'єкта користувача
                var newUser = new User
                {
                    user_name = request.user_name,
                    email = request.email,
                    password_hash = hashedPassword,
                    role = "user"
                };

                // 4. Збереження в Supabase через EF Core
                _context.Users.Add(newUser);
                await _context.SaveChangesAsync();

                // 5. НАДСИЛАННЯ ВІТАЛЬНОГО ЛИСТА
                _ = Task.Run(async () => 
                {
                    await _emailService.SendWelcomeEmailAsync(newUser.email, newUser.user_name);
                });

                return Ok(new { user_name = newUser.user_name, email = newUser.email, role = newUser.role });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Внутрішня помилка при реєстрації: {ex.Message}" });
            }
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(UserDto request)
        {
            if (string.IsNullOrWhiteSpace(request.password_hash) ||
                (string.IsNullOrWhiteSpace(request.email) && string.IsNullOrWhiteSpace(request.user_name)))
            {
                return BadRequest(new { message = "Вкажіть email або ім'я користувача та пароль." });
            }

            try
            {
                User? user = null;

                // Шукаємо користувача в базі даних за email або за іменем
                if (!string.IsNullOrWhiteSpace(request.email))
                {
                    user = await _context.Users.FirstOrDefaultAsync(u => u.email.ToLower() == request.email.ToLower());
                }
                else
                {
                    user = await _context.Users.FirstOrDefaultAsync(u => u.user_name.ToLower() == request.user_name.ToLower());
                }

                // Якщо користувача не знайдено або пароль не збігається
                if (user == null || !BCrypt.Net.BCrypt.Verify(request.password_hash, user.password_hash))
                {
                    return Unauthorized(new { message = "Невірний логін або пароль." });
                }

                return Ok(new { 
                    user_name = user.user_name,
                    email = user.email,
                    role = string.IsNullOrWhiteSpace(user.role) ? "user" : user.role
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Внутрішня помилка при вході: {ex.Message}" });
            }
        }

        // 1. ЕНДПОЇНТ: Запит коду відновлення
        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Email))
                return BadRequest(new { message = "Вкажіть ваш Email." });

            try
            {
                // Перевіряємо, чи існує такий користувач у базі Supabase
                var user = await _context.Users.FirstOrDefaultAsync(u => u.email.ToLower() == request.Email.ToLower());
                if (user == null)
                {
                    return BadRequest(new { message = "Користувача з таким Email не знайдено." });
                }

                // Генеруємо випадковий 6-значний код
                var random = new Random();
                string resetCode = random.Next(100000, 999999).ToString();

                // Записуємо в кеш пам'яті на 15 хвилин
                _resetCodes[user.email.ToLower()] = (resetCode, DateTime.UtcNow.AddMinutes(15));

                // Відправляємо лист у фоновому режимі (без блокування основного потоку)
                _ = Task.Run(async () =>
                {
                    await _emailService.SendResetCodeEmailAsync(user.email, user.user_name, resetCode);
                });

                return Ok(new { message = "Код підтвердження успішно відправлено на вашу пошту." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Помилка: {ex.Message}" });
            }
        }

        // 2. ЕНДПОЇНТ: Скидання пароля за допомогою отриманого коду
        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Code) || string.IsNullOrWhiteSpace(request.NewPassword))
                return BadRequest(new { message = "Усі поля є обов'язковими для заповнення." });

            string emailKey = request.Email.ToLower();

            // Перевіряємо, чи є взагалі код для цього email в пам'яті бекенду
            if (!_resetCodes.TryGetValue(emailKey, out var cacheData))
            {
                return BadRequest(new { message = "Код не знайдено або термін його дії минув. Запитайте код заново." });
            }

            // Перевіряємо, чи збігається введений користувачем код
            if (cacheData.Code != request.Code.Trim())
            {
                return BadRequest(new { message = "Невірний код підтвердження." });
            }

            // Перевіряємо, чи не закінчився час дії (15 хвилин)
            if (DateTime.UtcNow > cacheData.ExpiresAt)
            {
                _resetCodes.TryRemove(emailKey, out _); // Видаляємо протермінований код
                return BadRequest(new { message = "Термін дії коду вичерпано. Запитайте новий код." });
            }

            try
            {
                // Шукаємо користувача в базі Supabase
                var user = await _context.Users.FirstOrDefaultAsync(u => u.email.ToLower() == emailKey);
                if (user == null) return BadRequest(new { message = "Користувача не знайдено." });

                // Хешуємо новий пароль за допомогою BCrypt
                user.password_hash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);

                // Зберігаємо зміни у базі даних
                _context.Users.Update(user);
                await _context.SaveChangesAsync();

                // Видаляємо використаний код з пам'яті, щоб його не можна було використати повторно
                _resetCodes.TryRemove(emailKey, out _);

                return Ok(new { success = true, message = "Пароль успішно змінено! Тепер ви можете увійти." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Внутрішня помилка при оновленні пароля: {ex.Message}" });
            }
        }
    }

    // Ті самі ДТО класи, але з явними інструкціями для правильного маппінгу JSON-властивостей з фронтенду
    public class ForgotPasswordDto
    {
        [JsonPropertyName("email")]
        public string Email { get; set; } = string.Empty;
    }

    public class ResetPasswordDto
    {
        [JsonPropertyName("email")]
        public string Email { get; set; } = string.Empty;

        [JsonPropertyName("code")]
        public string Code { get; set; } = string.Empty;

        [JsonPropertyName("newPassword")]
        public string NewPassword { get; set; } = string.Empty;
    }
}