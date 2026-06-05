using Microsoft.EntityFrameworkCore;
using MovieRentalBackend.Models;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

    public DbSet<User> Users { get; set; }

    public DbSet<Movie> Movies { get; set; }

    public DbSet<Favourite> Favourites { get; set; }
    public DbSet<Rental> Rentals { get; set; }
    public DbSet<Transaction> Transactions { get; set; }
}