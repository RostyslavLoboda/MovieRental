using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.AspNetCore.Http;

namespace MovieRentalBackend.Models
{
    [Table("Movies")]
    public class Movie
    {
        [Key]
        [Column("movie_id")]
        public long movie_id { get; set; }

        [Column("title")]
        public string title { get; set; } = string.Empty;

        [Column("duration")]
        public long? duration { get; set; }

        [Column("description")]
        public string? description { get; set; }

        [Column("release_year")]
        public long? release_year { get; set; }

        [Column("poster_url")]
        public string? poster_url { get; set; }

        [Column("video_url")]
        public string? video_url { get; set; }
        
        [Column("genre")]
        public string? genre { get; set; }
        
        [Column("director")]
        public string? director { get; set; }
        
        [Column("rent_price")]
        public long? rent_price { get; set; }

    }

    public class CreateMovieFormDto
    {
        public string title { get; set; } = string.Empty;
        public long? duration { get; set; }
        public string? description { get; set; }
        public long? release_year { get; set; }
        public string? genre { get; set; }
        public string? director { get; set; }
        public long? rent_price { get; set; }
        public IFormFile? poster { get; set; }
        public IFormFile? video { get; set; }
    }
}