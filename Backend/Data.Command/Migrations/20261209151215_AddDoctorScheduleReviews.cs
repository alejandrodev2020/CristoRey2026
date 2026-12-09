using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Data.Command.Migrations
{
    /// <inheritdoc />
    public partial class AddDoctorScheduleReviews : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "nReviewsCount",
                table: "Doctor",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "sScheduleEnd",
                table: "Doctor",
                type: "character varying(5)",
                maxLength: 5,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "sScheduleStart",
                table: "Doctor",
                type: "character varying(5)",
                maxLength: 5,
                nullable: true);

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

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "nReviewsCount",
                table: "Doctor");

            migrationBuilder.DropColumn(
                name: "sScheduleEnd",
                table: "Doctor");

            migrationBuilder.DropColumn(
                name: "sScheduleStart",
                table: "Doctor");

            migrationBuilder.UpdateData(
                table: "AuthRole",
                keyColumn: "nAuthRoleId",
                keyValue: 1,
                column: "dCompDate",
                value: new DateTime(2026, 7, 16, 2, 38, 39, 88, DateTimeKind.Utc).AddTicks(6468));

            migrationBuilder.UpdateData(
                table: "AuthRole",
                keyColumn: "nAuthRoleId",
                keyValue: 2,
                column: "dCompDate",
                value: new DateTime(2026, 7, 16, 2, 38, 39, 88, DateTimeKind.Utc).AddTicks(6481));

            migrationBuilder.UpdateData(
                table: "AuthRole",
                keyColumn: "nAuthRoleId",
                keyValue: 3,
                column: "dCompDate",
                value: new DateTime(2026, 7, 16, 2, 38, 39, 88, DateTimeKind.Utc).AddTicks(6482));

            migrationBuilder.UpdateData(
                table: "ClientZone",
                keyColumn: "nClientZoneId",
                keyValue: 1,
                column: "dCompDate",
                value: new DateTime(2026, 7, 16, 2, 38, 39, 90, DateTimeKind.Utc).AddTicks(1024));
        }
    }
}
