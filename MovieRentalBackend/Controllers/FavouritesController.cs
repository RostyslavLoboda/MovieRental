using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MovieRentalBackend.Models;
using System;
using System.Threading.Tasks;

[ApiController]
[Route("api/favourites")]
public class FavouritesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public FavouritesController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpPost("add")]
    public async Task<IActionResult> AddToFavourites([FromBody] AddToFavouriteDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.user_name) || dto.movie_id <= 0)
        {
            return BadRequest("Некоректні дані запиту.");
        }

        try
        {
            // 1. Перевіряємо, чи цей фільм вже є в обраному для цього користувача
            var alreadyExists = await _context.Favourites.AnyAsync(f => 
                f.user_name.ToLower() == dto.user_name.ToLower() && f.movie_id == dto.movie_id);

            if (alreadyExists)
            {
                return BadRequest("Цей фільм вже додано до обраного.");
            }

            // 2. Створюємо новий запис
            var favouriteItem = new Favourite
            {
                user_name = dto.user_name,
                movie_id = dto.movie_id
            };

            _context.Favourites.Add(favouriteItem);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Фільм успішно додано до обраного!" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Помилка сервера: {ex.Message}");
        }
    }
[HttpGet("{user_name}")]
public async Task<IActionResult> GetFavourites(string user_name)
{
    if (string.IsNullOrWhiteSpace(user_name))
        return BadRequest("Ім'я користувача не вказано.");

    try
    {
        // Робимо JOIN між таблицею Favourites та Movies через Entity Framework
        var favouriteMovies = await _context.Favourites
            .Where(f => f.user_name.ToLower() == user_name.ToLower())
            .Join(_context.Movies, 
                  f => f.movie_id, 
                  m => m.movie_id, // перевір чи у моделі Movie первинний ключ названо саме так
                  (f, m) => m) // Вибираємо саме об'єкт фільму
            .ToListAsync();

        return Ok(favouriteMovies);
    }
    catch (Exception ex)
    {
        return StatusCode(500, $"Помилка сервера: {ex.Message}");
    }
}

[HttpDelete("{user_name}/{movie_id}")]
public async Task<IActionResult> RemoveFromFavourites(string user_name, long movie_id)
{
    if (string.IsNullOrWhiteSpace(user_name) || movie_id <= 0)
    {
        return BadRequest("Некоректні дані для видалення.");
    }

    try
    {
        // Шукаємо запис в базі даних
        var favouriteItem = await _context.Favourites
            .FirstOrDefaultAsync(f => f.user_name.ToLower() == user_name.ToLower() && f.movie_id == movie_id);

        if (favouriteItem == null)
        {
            return NotFound("Фільм не знайдено в обраному.");
        }

        // Видаляємо рядок та зберігаємо зміни
        _context.Favourites.Remove(favouriteItem);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Фільм успішно видалено з обраного!" });
    }
    catch (Exception ex)
    {
        return StatusCode(500, $"Помилка сервера: {ex.Message}");
    }
}
}