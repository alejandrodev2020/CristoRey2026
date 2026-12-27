using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Data.Command.Migrations
{
    /// <inheritdoc />
    public partial class AddClinicalRecordFileUrl : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_PatientClinicalRecordFile_Storage",
                table: "PatientClinicalRecordFile");

            migrationBuilder.DropColumn(
                name: "sCloudinaryFormat",
                table: "PatientClinicalRecordFile");

            migrationBuilder.AddColumn<string>(
                name: "sUrl",
                table: "PatientClinicalRecordFile",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_PatientClinicalRecordFile_Storage",
                table: "PatientClinicalRecordFile",
                sql: "\"nSize\" > 0 AND ((\"sData\" IS NOT NULL AND octet_length(\"sData\") = \"nSize\" AND \"sCloudinaryPublicId\" IS NULL AND \"sUrl\" IS NULL) OR (\"sData\" IS NULL AND length(\"sCloudinaryPublicId\") > 0 AND length(\"sUrl\") > 0 AND \"sCloudinaryPublicId\" IS NOT NULL AND \"sUrl\" IS NOT NULL))");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_PatientClinicalRecordFile_Storage",
                table: "PatientClinicalRecordFile");

            migrationBuilder.DropColumn(
                name: "sUrl",
                table: "PatientClinicalRecordFile");

            migrationBuilder.AddColumn<string>(
                name: "sCloudinaryFormat",
                table: "PatientClinicalRecordFile",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_PatientClinicalRecordFile_Storage",
                table: "PatientClinicalRecordFile",
                sql: "\"nSize\" > 0 AND ((\"sData\" IS NOT NULL AND octet_length(\"sData\") = \"nSize\" AND \"sCloudinaryPublicId\" IS NULL AND \"sCloudinaryFormat\" IS NULL) OR (\"sData\" IS NULL AND length(\"sCloudinaryPublicId\") > 0 AND length(\"sCloudinaryFormat\") > 0 AND \"sCloudinaryPublicId\" IS NOT NULL AND \"sCloudinaryFormat\" IS NOT NULL))");
        }
    }
}
