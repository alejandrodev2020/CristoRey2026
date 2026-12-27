using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Data.Command.Migrations
{
    /// <inheritdoc />
    public partial class AddPatientClinicalRecords : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PatientClinicalRecord",
                columns: table => new
                {
                    nPatientClinicalRecordId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    nPatientId = table.Column<int>(type: "integer", nullable: false),
                    nDoctorId = table.Column<int>(type: "integer", nullable: false),
                    nUsercode = table.Column<int>(type: "integer", nullable: false),
                    dCreate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    dCompDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    bStatus = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PatientClinicalRecord", x => x.nPatientClinicalRecordId);
                    table.ForeignKey(
                        name: "FK_PatientClinicalRecord_Doctor_nDoctorId",
                        column: x => x.nDoctorId,
                        principalTable: "Doctor",
                        principalColumn: "nDoctorId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PatientClinicalRecord_Patient_nPatientId",
                        column: x => x.nPatientId,
                        principalTable: "Patient",
                        principalColumn: "nPatientId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "PatientClinicalRecordFile",
                columns: table => new
                {
                    nPatientClinicalRecordFileId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    nPatientClinicalRecordId = table.Column<int>(type: "integer", nullable: false),
                    nClinicalHistoryId = table.Column<int>(type: "integer", nullable: true),
                    sFileName = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    sContentType = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    nSize = table.Column<long>(type: "bigint", nullable: false),
                    sData = table.Column<byte[]>(type: "bytea", nullable: true),
                    sCloudinaryPublicId = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    sCloudinaryFormat = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                    nUsercode = table.Column<int>(type: "integer", nullable: false),
                    dCreate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    dCompDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    bStatus = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PatientClinicalRecordFile", x => x.nPatientClinicalRecordFileId);
                    table.CheckConstraint("CK_PatientClinicalRecordFile_Storage", "\"nSize\" > 0 AND ((\"sData\" IS NOT NULL AND octet_length(\"sData\") = \"nSize\" AND \"sCloudinaryPublicId\" IS NULL AND \"sCloudinaryFormat\" IS NULL) OR (\"sData\" IS NULL AND length(\"sCloudinaryPublicId\") > 0 AND length(\"sCloudinaryFormat\") > 0 AND \"sCloudinaryPublicId\" IS NOT NULL AND \"sCloudinaryFormat\" IS NOT NULL))");
                    table.ForeignKey(
                        name: "FK_PatientClinicalRecordFile_ClinicalHistory_nClinicalHistoryId",
                        column: x => x.nClinicalHistoryId,
                        principalTable: "ClinicalHistory",
                        principalColumn: "nClinicalHistoryId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PatientClinicalRecordFile_PatientClinicalRecord_nPatientCli~",
                        column: x => x.nPatientClinicalRecordId,
                        principalTable: "PatientClinicalRecord",
                        principalColumn: "nPatientClinicalRecordId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PatientClinicalRecord_nDoctorId",
                table: "PatientClinicalRecord",
                column: "nDoctorId");

            migrationBuilder.CreateIndex(
                name: "IX_PatientClinicalRecord_nPatientId_nDoctorId",
                table: "PatientClinicalRecord",
                columns: new[] { "nPatientId", "nDoctorId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PatientClinicalRecordFile_nClinicalHistoryId",
                table: "PatientClinicalRecordFile",
                column: "nClinicalHistoryId");

            migrationBuilder.CreateIndex(
                name: "IX_PatientClinicalRecordFile_nPatientClinicalRecordId",
                table: "PatientClinicalRecordFile",
                column: "nPatientClinicalRecordId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PatientClinicalRecordFile");

            migrationBuilder.DropTable(
                name: "PatientClinicalRecord");

            migrationBuilder.UpdateData(
                table: "ClientZone",
                keyColumn: "nClientZoneId",
                keyValue: 1,
                column: "dCompDate",
                value: new DateTime(2026, 12, 14, 2, 32, 43, 589, DateTimeKind.Utc).AddTicks(2277));
        }
    }
}
