using backend.Data;
using backend.DTO;
using backend.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace backend.Services
{
    public class AuthService (UserDbContext context, IConfiguration configuration) : IAuthService
    {
        //=======LOGIN========
        public async Task<AuthResponseDto?> LoginAsync(LoginDto request)
        {
            var user = await context.Users.FirstOrDefaultAsync(u => u.Username == request.Username);
            if (user is null)
                return null; // User not found
        

            if (new PasswordHasher<User>().VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed) 
            {
                return null;
            }

            var accessToken = CreateToken(user);
            var refreshToken = GenerateRefreshToken();

            var refreshEntity = new RefreshToken
            {
                Token = refreshToken,
                UserId = user.Id,
                Expires = DateTime.UtcNow.AddDays(7),
                IsRevoked = false
            };

            context.RefreshTokens.Add(refreshEntity);
            await context.SaveChangesAsync();

            return new AuthResponseDto
            {
                AccessToken = accessToken,
                RefreshToken = refreshToken
            };
        }

        //=========REGISTER========
        public async Task<User?> RegisterAsync(UserDto request)
        {
            if (await context.Users.AnyAsync(u => u.Username == request.Username))
            {
                return null; // User already exists
            }

            var user = new User();
            var hashedPassword = new PasswordHasher<User>().HashPassword(user, request.Password);

            user.Username = request.Username;
            user.PasswordHash = hashedPassword;
            user.Role = string.IsNullOrWhiteSpace(request.Role) ? "Seeker" : request.Role;
            user.ProfilePictureUrl = string.IsNullOrWhiteSpace(request.ProfilePictureUrl)
                    ? "https://example.com/default-profile.png"
                    : request.ProfilePictureUrl;
            user.Email = request.Email;
            user.ContactNumber = request.ContactNumber;

            context.Users.Add(user);
            await context.SaveChangesAsync();

            return user;
        }

        // ================= REFRESH TOKEN =================
        public async Task<AuthResponseDto?> RefreshTokenAsync(string refreshToken)
        {
            var token = await context.RefreshTokens
                .Include(x => x.User)
                .FirstOrDefaultAsync(x => x.Token == refreshToken);

            if (token is null || token.IsRevoked || token.Expires < DateTime.UtcNow)
                return null;

            token.IsRevoked = true;

            var newAccessToken = CreateToken(token.User);
            var newRefreshToken = GenerateRefreshToken();

            context.RefreshTokens.Add(new RefreshToken
            {
                Token = newRefreshToken,
                UserId = token.User.Id,
                Expires = DateTime.UtcNow.AddDays(7),
                IsRevoked = false
            });

            await context.SaveChangesAsync();

            return new AuthResponseDto
            {
                AccessToken = newAccessToken,
                RefreshToken = newRefreshToken
            };
        }

        //=========LOGOUT========
        public async Task LogoutAsync(string refreshToken)
        {
            var token = await context.RefreshTokens
                .FirstOrDefaultAsync(x => x.Token == refreshToken);

            if (token != null)
            {
                token.IsRevoked = true;
                await context.SaveChangesAsync();
            }
        }

        //=======ACCESS TOKEN========
        private string CreateToken(User user)
        {
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.Name, user.Username),
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Role, user.Role)
            };


            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(configuration.GetValue<string>("AppSettings:Token")!));

            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha512);

            var tokenDescriptor = new JwtSecurityToken(
                issuer: configuration.GetValue<string>("AppSettings:Issuer"),
                audience: configuration.GetValue<string>("AppSettings:Audience"),
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(15),
                signingCredentials: creds
                );

            return new JwtSecurityTokenHandler().WriteToken(tokenDescriptor);
        }

        //=======REFRESH TOKEN GENERATOR ========
        private string GenerateRefreshToken()
        {
            return Convert.ToBase64String(Guid.NewGuid().ToByteArray());
        }
    }
}
