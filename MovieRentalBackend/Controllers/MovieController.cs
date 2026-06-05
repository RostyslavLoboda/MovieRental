using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MovieRentalBackend.Models;
using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class MoviesController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IWebHostEnvironment _env;

    private static readonly string[] AllowedPosterExtensions = { ".jpg", ".jpeg", ".png", ".webp", ".gif" };
    private static readonly string[] AllowedVideoExtensions = { ".mp4", ".webm", ".ogg", ".mov" };

    public MoviesController(ApplicationDbContext context, IWebHostEnvironment env)
    {
        _context = context;
        _env = env;
    }

    [HttpGet]
    public async Task<IActionResult> GetAllMovies()
    {
        try
        {
            var movies = await _context.Movies.ToListAsync();
            return Ok(movies);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Внутрішня помилка сервера БД: {ex.Message} | Inner: {ex.InnerException?.Message}");
        }
    }

    [HttpPost]
    [RequestSizeLimit(524_288_000)]
    [RequestFormLimits(MultipartBodyLengthLimit = 524_288_000)]
    public async Task<IActionResult> CreateMovie([FromForm] CreateMovieFormDto form)
    {
        if (string.IsNullOrWhiteSpace(form.title))
            return BadRequest("Назва фільму обов'язкова.");

        if (form.poster == null || form.poster.Length == 0)
            return BadRequest("Завантажте файл постера.");

        if (form.video == null || form.video.Length == 0)
            return BadRequest("Завантажте файл відео.");

        try
        {
            var posterUrl = await SaveUploadedFileAsync(form.poster, "posters", AllowedPosterExtensions);
            var videoUrl = await SaveUploadedFileAsync(form.video, "videos", AllowedVideoExtensions);

            var movie = new Movie
            {
                title = form.title.Trim(),
                duration = form.duration,
                description = form.description?.Trim(),
                release_year = form.release_year,
                poster_url = posterUrl,
                video_url = videoUrl,
                genre = form.genre?.Trim(),
                director = form.director?.Trim(),
                rent_price = form.rent_price
            };

            _context.Movies.Add(movie);
            await _context.SaveChangesAsync();

            return Ok(movie);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Не вдалося додати фільм: {ex.Message}");
        }
    }

    private async Task<string> SaveUploadedFileAsync(IFormFile file, string subfolder, string[] allowedExtensions)
    {
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!allowedExtensions.Contains(extension))
        {
            throw new ArgumentException($"Недопустимий формат файлу: {extension}");
        }

        var uploadsDir = Path.Combine(_env.WebRootPath, "uploads", subfolder);
        Directory.CreateDirectory(uploadsDir);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(uploadsDir, fileName);

        await using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        return $"{Request.Scheme}://{Request.Host}/uploads/{subfolder}/{fileName}";
    }
}
