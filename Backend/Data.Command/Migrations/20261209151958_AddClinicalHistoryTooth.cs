using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Data.Command.Migrations
{
    /// <inheritdoc />
    public partial class AddClinicalHistoryTooth : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ClinicalHistoryTooth",
                columns: table => new
                {
                    nClinicalHistoryToothId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    nClinicalHistoryId = table.Column<int>(type: "integer", nullable: false),
                    nToothCode = table.Column<int>(type: "integer", nullable: false),
                    nConditionId = table.Column<int>(type: "integer", nullable: false),
                    sProcedure = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    sSurface = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                    sNotes = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    nUsercode = table.Column<int>(type: "integer", nullable: false),
                    dCreate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    dCompDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    bStatus = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClinicalHistoryTooth", x => x.nClinicalHistoryToothId);
                    table.ForeignKey(
                        name: "FK_ClinicalHistoryTooth_ClinicalHistory_nClinicalHistoryId",
                        column: x => x.nClinicalHistoryId,
                        principalTable: "ClinicalHistory",
                        principalColumn: "nClinicalHistoryId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.UpdateData(
                table: "AuthRole",
                keyColumn: "nAuthRoleId",
                keyValue: 1,
                column: "dCompDate",
                value: new DateTime(2026, 12, 9, 15, 19, 58, 225, DateTimeKind.Utc).AddTicks(7672));

            migrationBuilder.UpdateData(
                table: "AuthRole",
                keyColumn: "nAuthRoleId",
                keyValue: 2,
                column: "dCompDate",
                value: new DateTime(2026, 12, 9, 15, 19, 58, 225, DateTimeKind.Utc).AddTicks(7709));

            migrationBuilder.UpdateData(
                table: "AuthRole",
                keyColumn: "nAuthRoleId",
                keyValue: 3,
                column: "dCompDate",
                value: new DateTime(2026, 12, 9, 15, 19, 58, 225, DateTimeKind.Utc).AddTicks(7710));

            migrationBuilder.UpdateData(
                table: "ClientZone",
                keyColumn: "nClientZoneId",
                keyValue: 1,
                column: "dCompDate",
                value: new DateTime(2026, 12, 9, 15, 19, 58, 226, DateTimeKind.Utc).AddTicks(3403));

            migrationBuilder.CreateIndex(
                name: "IX_ClinicalHistoryTooth_nClinicalHistoryId",
                table: "ClinicalHistoryTooth",
                column: "nClinicalHistoryId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClinicalHistoryTooth");

            migrationBuilder.UpdateData(
                table: "AuthRole",
                keyColumn: "nAuthRoleId",
                keyValue: 1,
                column: "dCompDate",
                value: new DateTime(2026, 12, 9, 15, 12, 14, 958, DateTimeKind.Utc).AddTicks(9468));

            migrationBuilder.UpdateData(
                table: "AuthRole",
                keyColumn: "nAuthRoleId",
                keyValue: 2,
                column: "dCompDate",
                value: new DateTime(2026, 12, 9, 15, 12, 14, 958, DateTimeKind.Utc).AddTicks(9478));

            migrationBuilder.UpdateData(
                table: "AuthRole",
                keyColumn: "nAuthRoleId",
                keyValue: 3,
                column: "dCompDate",
                value: new DateTime(2026, 12, 9, 15, 12, 14, 958, DateTimeKind.Utc).AddTicks(9479));

            migrationBuilder.UpdateData(
                table: "ClientZone",
                keyColumn: "nClientZoneId",
                keyValue: 1,
                column: "dCompDate",
                value: new DateTime(2026, 12, 9, 15, 12, 14, 959, DateTimeKind.Utc).AddTicks(5258));
        }
    }
}
