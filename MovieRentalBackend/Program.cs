using Microsoft.EntityFrameworkCore;
using MovieRentalBackend.Services;
// Якщо твій клас ApplicationDbContext лежить в іншій папці (наприклад, Data), 
// розкоментуй і вкажи правильний namespace:
// using MovieRentalBackend.Data; 

var builder = WebApplication.CreateBuilder(args);

// 1. РЕЄСТРАЦІЯ ЕNTITY FRAMEWORK CORE ДЛЯ POSTGRESQL:
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// 2. НАЛАШТУВАННЯ CORS (щоб фронтенд міг спокійно надсилати запити на бекенд):
builder.Services.AddCors(options => {
    options.AddPolicy("AllowFrontend", policy => {
        policy.AllowAnyOrigin() // Дозволяє запити з будь-якого порту (наприклад, Live Server 5500)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

builder.Services.AddControllers();
builder.Services.AddHttpClient(); // Фабрика для HttpClient, яка потрібна твого AuthController
builder.Services.AddScoped<IEmailService, EmailService>();
var app = builder.Build();

var uploadsRoot = Path.Combine(app.Environment.WebRootPath, "uploads");
Directory.CreateDirectory(Path.Combine(uploadsRoot, "posters"));
Directory.CreateDirectory(Path.Combine(uploadsRoot, "videos"));

// 3. АКТИВУЙ CORS (обов'язково перед кодом авторизації та мапінгу контролерів):
app.UseCors("AllowFrontend");

app.UseStaticFiles();

app.UseAuthorization();
app.MapControllers();

app.Run();