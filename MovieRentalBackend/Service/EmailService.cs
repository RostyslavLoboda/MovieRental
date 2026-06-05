using Microsoft.Extensions.Configuration;
using System;
using System.Net;
using System.Net.Mail;
using System.Threading.Tasks;

namespace MovieRentalBackend.Services
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;

        public EmailService(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        public async Task SendWelcomeEmailAsync(string toEmail, string userName)
        {
            try
            {
                // Зчитуємо конфігурацію
                var smtpServer = _configuration["SmtpSettings:Server"];
                var smtpPort = int.Parse(_configuration["SmtpSettings:Port"]);
                var senderEmail = _configuration["SmtpSettings:SenderEmail"];
                var senderName = _configuration["SmtpSettings:SenderName"];
                var password = _configuration["SmtpSettings:Password"];

                // Налаштовуємо SMTP клієнт
                using var client = new SmtpClient(smtpServer, smtpPort)
                {
                    Credentials = new NetworkCredential(senderEmail, password),
                    EnableSsl = true // Обов'язково для Gmail
                };

                // Створюємо сам лист
                var mailMessage = new MailMessage
                {
                    From = new MailAddress(senderEmail, senderName),
                    Subject = "Ласкаво просимо до нашого кінотеатру! 🎬",
                    // Дозволяємо HTML-теги для красивого оформлення листа
                    IsBodyHtml = true, 
                    Body = $@"
                        <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;'>
                            <h2 style='color: #e50914; text-align: center;'>Вітаємо з реєстрацією, {userName}! 🎉</h2>
                            <p style='font-size: 16px; line-height: 1.5; color: #333;'>
                                Дякуємо, що приєдналися до нашої платформи оренди фільмів. Тепер вам доступний величезний каталог світового кінематографа!
                            </p>
                            <div style='background-color: #f9f9f9; padding: 15px; border-left: 4px solid #e50914; margin: 20px 0;'>
                                <strong style='font-size: 18px; color: #111;'>Приємного перегляду! 🍿</strong>
                            </div>
                            <p style='font-size: 14px; color: #777; text-align: center; margin-top: 30px;'>
                                © {DateTime.Now.Year} MovieRental. Всі права захищені.
                            </p>
                        </div>"
                };

                mailMessage.To.Add(toEmail);

                // Відправляємо асинхронно, щоб бекенд не зависав під час відправки
                await client.SendMailAsync(mailMessage);
                Console.WriteLine($"[EMAIL] Вітальний лист успішно відправлено на {toEmail}");
            }
            catch (Exception ex)
            {
                // Логуємо помилку, але не «ламаємо» реєстрацію користувача, якщо впав сервер пошти
                Console.WriteLine($"[EMAIL ERROR] Не вдалося відправити лист: {ex.Message}");
            }
        }
public async Task SendResetCodeEmailAsync(string toEmail, string userName, string code)
{
    try
    {
        var smtpServer = _configuration["SmtpSettings:Server"];
        var smtpPort = int.Parse(_configuration["SmtpSettings:Port"]);
        var senderEmail = _configuration["SmtpSettings:SenderEmail"];
        var senderName = _configuration["SmtpSettings:SenderName"];
        var password = _configuration["SmtpSettings:Password"];

        using var client = new SmtpClient(smtpServer, smtpPort)
        {
            Credentials = new NetworkCredential(senderEmail, password),
            EnableSsl = true
        };

        var mailMessage = new MailMessage
        {
            From = new MailAddress(senderEmail, senderName),
            Subject = "Відновлення пароля | Movie Rental 🔑",
            IsBodyHtml = true,
            Body = $@"
                <div style='font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;'>
                    <h2 style='color: #111; text-align: center;'>Запит на відновлення пароля</h2>
                    <p style='font-size: 15px; color: #333;'>Вітаємо, {userName}!</p>
                    <p style='font-size: 15px; color: #555; line-height: 1.5;'>
                        Ми отримали запит на скидання пароля для вашого облікового запису. Використовуйте цей код для підтвердження зміни. Код дійсний протягом 15 хвилин.
                    </p>
                    <div style='text-align: center; margin: 30px 0;'>
                        <span style='font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #e50914; background: #f5f5f5; padding: 10px 20px; border-radius: 5px; border: 1px dashed #ccc;'>
                            {code}
                        </span>
                    </div>
                    <p style='font-size: 13px; color: #999; text-align: center;'>
                        Якщо ви не надсилали цей запит, просто проігноруйте цей лист.
                    </p>
                </div>"
        };

        mailMessage.To.Add(toEmail);
        await client.SendMailAsync(mailMessage);
        Console.WriteLine($"[EMAIL] Код відновлення {code} відправлено на {toEmail}");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[EMAIL ERROR] Помилка відправки коду відновлення: {ex.Message}");
    }
}
    }
}