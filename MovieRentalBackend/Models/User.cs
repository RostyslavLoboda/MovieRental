using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MovieRentalBackend.Models
{
    [Table("Users")]
    public class User
    {
        [Key]
        [Column("email")]
        public string email { get; set; } = string.Empty;

        [Column("user_name")]
        public string user_name { get; set; } = string.Empty;

        [Column("password_hash")]
        public string password_hash { get; set; } = string.Empty;

        [Column("role")]
        public string role { get; set; } = string.Empty;
    }

    public class UserDto
    {
        public string user_name { get; set; } = string.Empty;
        public string email { get; set; } = string.Empty;
        public string password_hash { get; set; } = string.Empty;
        public string role { get; set; } = string.Empty;
    }
}
