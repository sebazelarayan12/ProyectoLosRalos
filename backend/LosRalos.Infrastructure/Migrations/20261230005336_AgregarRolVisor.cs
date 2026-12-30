using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LosRalos.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AgregarRolVisor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "chk_usuario_rol",
                table: "usuarios");

            migrationBuilder.AddCheckConstraint(
                name: "chk_usuario_rol",
                table: "usuarios",
                sql: "\"Rol\" IN ('Admin', 'Administrativo', 'Visor')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "chk_usuario_rol",
                table: "usuarios");

            migrationBuilder.AddCheckConstraint(
                name: "chk_usuario_rol",
                table: "usuarios",
                sql: "\"Rol\" IN ('Admin', 'Administrativo')");
        }
    }
}
