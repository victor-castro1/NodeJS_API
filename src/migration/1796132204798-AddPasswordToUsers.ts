import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddPasswordToUsers1796132204798 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn("users", new TableColumn({
            name: "password",
            type: "varchar",
            length: "255",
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
        await queryRunner.dropColumn("users", "password")
    }
}