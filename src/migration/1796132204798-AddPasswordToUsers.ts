import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddPasswordToUsers1796132204798 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn('Users', new TableColumn({
            name:"password",
            type:"varchar",
            isNullable: false, // O campo nunca vai ser nulo
        }));

        // Ajustar a ordem da coluna no banco de dados
        await queryRunner.query(`ALTER TABLE users MODIFY COLUMN password varchar(255) AFTER email`);

    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("users", "password")
    }

}
