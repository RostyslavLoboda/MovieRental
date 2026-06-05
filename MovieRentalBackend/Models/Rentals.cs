using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MovieRentalBackend.Models
{
    [Table("Rentals")]
    public class Rental
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        [Column("rental_id")]
        public long rental_id { get; set; }

        [Column("user_name")]
        public string user_name { get; set; } = string.Empty;

        [Column("movie_id")]
        public long movie_id { get; set; }

        [Column("rental_at")]
        public DateTime rental_at { get; set; } = DateTime.UtcNow;

        [Column("expires_at")]
        public DateTime expires_at { get; set; }
    }

    [Table("Transactions")]
    public class Transaction
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        [Column("transaction_id")]
        public long transaction_id { get; set; }

        [Column("rental_id")]
        public long rental_id { get; set; }

        [Column("amount")]
        public decimal amount { get; set; }

        [Column("paid_at")]
        public DateTime paid_at { get; set; } = DateTime.UtcNow;
    }

    public class CreateRentalDto
    {
        public string user_name { get; set; } = string.Empty;
        public long movie_id { get; set; }
        public decimal amount { get; set; }
    }
}