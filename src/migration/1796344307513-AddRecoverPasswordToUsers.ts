import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddRecoverPasswordToUsers1796344307513 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn("users", new TableColumn({
            name: "recoveryPassword",
            type: "varchar",
            length: "255",
            isUnique: true,
            isNullable: true,
        }));

        await queryRunner.query(
            "UPDATE users SET password = '' WHERE password IS NULL"
        );

        await queryRunner.query(
            "ALTER TABLE users MODIFY COLUMN password varchar(255) NOT NULL AFTER email"
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("users", "recoveryPassword")
    }

}
