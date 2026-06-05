using System.Threading.Tasks;

namespace MovieRentalBackend.Services
{
    public interface IEmailService
    {
        Task SendWelcomeEmailAsync(string toEmail, string userName);
        Task SendResetCodeEmailAsync(string toEmail, string userName, string code);
    }
}