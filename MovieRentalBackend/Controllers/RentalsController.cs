using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MovieRentalBackend.Models;
using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Stripe;
using Stripe.Checkout;

namespace MovieRentalBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class RentalsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;

        public RentalsController(ApplicationDbContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }

        // 1. Отримати всі оренди (для адмінки)
        [HttpGet]
        public async Task<IActionResult> GetAllRentals()
        {
            try
            {
                var rentals = await _context.Rentals
                    .OrderByDescending(r => r.rental_at)
                    .Select(r => new
                    {
                        r.rental_id,
                        r.user_name,
                        r.movie_id,
                        r.rental_at,
                        r.expires_at
                    })
                    .ToListAsync();

                return Ok(rentals);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Не вдалося завантажити Rentals: {ex.Message}");
            }
        }

        // 2. Отримати всі транзакції (для адмінки)
        [HttpGet("transactions")]
        public async Task<IActionResult> GetAllTransactions()
        {
            try
            {
                var transactions = await _context.Transactions
                    .OrderByDescending(t => t.paid_at)
                    .Select(t => new
                    {
                        t.transaction_id,
                        t.rental_id,
                        t.amount,
                        t.paid_at
                    })
                    .ToListAsync();

                return Ok(transactions);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Не вдалося завантажити Transactions: {ex.Message}");
            }
        }

        // 3. Отримати активні оренди з інформацією про фільм (для профілю користувача)
        [HttpGet("active/{userName}")]
        public async Task<IActionResult> GetActiveRentals(string userName)
        {
            if (string.IsNullOrWhiteSpace(userName))
            {
                return BadRequest(new { message = "Ім'я користувача не вказано." });
            }

            try
            {
                var activeRentals = await _context.Rentals
                    .Where(r => r.user_name.ToLower() == userName.ToLower() && r.expires_at > DateTime.UtcNow)
                    .Join(_context.Movies,
                          rental => rental.movie_id,
                          movie => movie.movie_id,
                          (rental, movie) => new
                          {
                              rental.rental_id,
                              rental.movie_id,
                              rental.expires_at,
                              movie.title,
                              poster_url = movie.poster_url,
                              video_url = movie.video_url
                          })
                    .ToListAsync();

                return Ok(activeRentals);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Не вдалося завантажити активні оренди: {ex.Message}");
            }
        }

        // ==================== STRIPE ІНТЕГРАЦІЯ ====================

        // 4. КРОК 1 ДЛЯ STRIPE: Створення платіжної сесії
        [HttpPost("prepare-stripe")]
        public async Task<IActionResult> PrepareStripe([FromBody] CreateRentalDto request)
        {
            if (string.IsNullOrWhiteSpace(request.user_name) || request.movie_id <= 0 || request.amount <= 0)
            {
                return BadRequest(new { message = "Некоректні дані запиту." });
            }

            // Перевірка на вже наявну активну оренду
            var activeRental = await _context.Rentals
                .FirstOrDefaultAsync(r => r.user_name.ToLower() == request.user_name.ToLower() && r.movie_id == request.movie_id && r.expires_at > DateTime.UtcNow);

            if (activeRental != null)
            {
                return BadRequest(new { message = "Ви вже орендували цей фильм. Він доступний у вашому профілі." });
            }

            // Ініціалізуємо секретний ключ Stripe з конфігурації
            StripeConfiguration.ApiKey = _configuration["Stripe:SecretKey"];

            try
            {
                var options = new SessionCreateOptions
                {
                    PaymentMethodTypes = new List<string> { "card" }, // Приймаємо картки
                    LineItems = new List<SessionLineItemOptions>
                    {
                        new SessionLineItemOptions
                        {
                            PriceData = new SessionLineItemPriceDataOptions
                            {
                                UnitAmount = (long)(request.amount * 100), // Ціна в копійках (наприклад, 100 грн = 10000 копійок)
                                Currency = "uah", 
                                ProductData = new SessionLineItemPriceDataProductDataOptions
                                {
                                    Name = $"Оренда фільму ID {request.movie_id}",
                                },
                            },
                            Quantity = 1,
                        },
                    },
                    Mode = "payment",
                    // Перенаправлення після оплати (передаємо статус, фільм та ціну як параметри)
                    SuccessUrl = $"http://127.0.0.1:5500/frontend/profile.html?status=success&movie_id={request.movie_id}&amount={request.amount}",
                    CancelUrl = $"http://127.0.0.1:5500/frontend/profile.html?status=cancel",
                };

                var service = new SessionService();
                Session session = await service.CreateAsync(options);

                // Повертаємо посилання на готову платіжну сторінку Stripe
                return Ok(new { checkoutUrl = session.Url });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Помилка Stripe: {ex.Message}" });
            }
        }

        // 5. КРОК 2 ДЛЯ STRIPE: Локальне підтвердження та запис у базу даних
        // Фронтенд робить запит сюди, коли бачить у себе в URL параметри '?status=success'
        [HttpPost("confirm-stripe")]
        public async Task<IActionResult> ConfirmStripe([FromBody] CreateRentalDto request)
        {
            if (string.IsNullOrWhiteSpace(request.user_name) || request.movie_id <= 0 || request.amount <= 0)
            {
                return BadRequest(new { message = "Некоректні дані для збереження оренди." });
            }

            // Перевіряємо, чи випадково вже не створили цю оренду
            var existingRental = await _context.Rentals
                .FirstOrDefaultAsync(r => r.user_name.ToLower() == request.user_name.ToLower() && r.movie_id == request.movie_id && r.expires_at > DateTime.UtcNow);

            if (existingRental != null)
            {
                return Ok(new { message = "Оренда вже успішно активована." });
            }

            using var dbTransaction = await _context.Database.BeginTransactionAsync();
            try
            {
                // Створюємо запис про оренду
                var rental = new Rental
                {
                    user_name = request.user_name,
                    movie_id = request.movie_id,
                    rental_at = DateTime.UtcNow,
                    expires_at = DateTime.UtcNow.AddDays(2) // Оренда на 2 дні
                };

                _context.Rentals.Add(rental);
                await _context.SaveChangesAsync(); 

                // Створюємо фінансову транзакцію
                var transaction = new Transaction
                {
                    rental_id = rental.rental_id,
                    amount = request.amount,
                    paid_at = DateTime.UtcNow
                };

                _context.Transactions.Add(transaction);
                await _context.SaveChangesAsync();

                // Якщо фільм був в обраному, видаляємо його звідти
                var favouriteItem = await _context.Favourites
                    .FirstOrDefaultAsync(f => f.user_name.ToLower() == request.user_name.ToLower() && f.movie_id == request.movie_id);

                if (favouriteItem != null)
                {
                    _context.Favourites.Remove(favouriteItem);
                    await _context.SaveChangesAsync();
                }

                await dbTransaction.CommitAsync();
                return Ok(new { success = true, message = "Фільм успішно орендовано через Stripe!" });
            }
            catch (Exception ex)
            {
                await dbTransaction.RollbackAsync();
                return StatusCode(500, $"Помилка бази даних при активації фільму: {ex.Message}");
            }
        }
     } 
}