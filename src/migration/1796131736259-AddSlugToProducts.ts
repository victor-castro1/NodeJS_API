import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddSlugToProducts1796131736259 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn("products", new TableColumn({
            name: "slug",
            type: "varchar",
            length: "255",
            isUnique: true,
            isNullable: true,
        }));

        await queryRunner.addColumn("products", new TableColumn({
            name: "description",
            type: "text",
            isNullable: true,
        }));

        await queryRunner.addColumn("products", new TableColumn({
            name: "price",
            type: "decimal",
            precision: 10,
            scale: 2,
            isNullable: true,
        }));

        await queryRunner.query(
            "ALTER TABLE products MODIFY COLUMN slug varchar(255) NOT NULL AFTER name"
        );

        await queryRunner.query(
            "ALTER TABLE products MODIFY COLUMN description text NOT NULL AFTER slug"
        );

        await queryRunner.query(
            "ALTER TABLE products MODIFY COLUMN price decimal(10,2) NOT NULL AFTER description"
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("products", "price");
        await queryRunner.dropColumn("products", "description");
        await queryRunner.dropColumn("products", "slug");
    }

}