using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MovieRentalBackend.Models
{
    [Table("Favourites")]
    public class Favourite
    {
        [Key]
        [Column("favourites_id")]
        public long favourites_id { get; set; }

        [Column("user_name")]
        public string user_name { get; set; } = string.Empty;

        [Column("movie_id")]
        public long movie_id { get; set; }
    }

    public class AddToFavouriteDto
    {
        public string user_name { get; set; } = string.Empty;
        public long movie_id { get; set; }
    }
}