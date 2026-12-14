using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service.Query.DashboardQuery;

namespace Api.Controllers
{
    [ApiController]
    [Route("api/dashboard")]
    [Authorize(Roles = "Administrador")]
    public class DashboardController : ControllerBase
    {
        private readonly IMediator _mediator;

        public DashboardController(IMediator mediator) => _mediator = mediator;

        /// <summary>Resumen del panel del administrador.</summary>
        [HttpGet]
        public async Task<ActionResult<DashboardModel>> Get([FromQuery] GetDashboardQuery query)
            => Ok(await _mediator.Send(query));
    }
}
