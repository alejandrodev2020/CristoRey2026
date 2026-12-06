using Resources.Domain.Entities.Repository;
using System.Threading.Tasks;

namespace Domain.Entities.AuthAggregate
{
    public interface  IAuthUserRepository: IRepository<AuthUser>
    {
        public Task<AuthUser> FindByIdAsync(int id);
        /// <summary>Desactiva el token FCM en los demás usuarios: un teléfono solo notifica al usuario logueado.</summary>
        public Task DeactivateDeviceTokenForOthersAsync(string token, int userId);
    }
}
