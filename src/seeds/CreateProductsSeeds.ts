import { DataSource } from "typeorm"
import { Product } from "../entity/Products"
import { ProductCategory } from "../entity/Product_categories"
import { ProductSituation } from "../entity/Products_situations"

export default class CreateProductsSeeds {

    public async run (dataSource: DataSource): Promise<void> {
        console.log("Iniciando o seed para a tabela 'Product'...")

        const productRepository = dataSource.getRepository(Product);
        const productCategoryRepository = dataSource.getRepository(ProductCategory);
        const productSituationRepository = dataSource.getRepository(ProductSituation);

        const products = [
            Object.assign(new Product(), {
                name: "Curso: Estrutura de Dados e Algoritmos (DSA) - Aprenda do Básico ao Avançado",
                slug: "curso-estrutura-de-dados-e-algoritmos-dsa-aprenda-do-basico-ao-avancado",
                description: "Aprenda DSA para se tornar pelo menos um desenvolvedor competente na vida real.",
                price: 200.00,
                situation: Object.assign(new ProductSituation(), { name: "Disponível" }),
                category: Object.assign(new ProductCategory(), { name: "Curso de Programação" })
            }),

            Object.assign(new Product(), {
                name: "Curso de Kotlin para Android: Do Básico ao Avançado",
                slug: "curso-de-kotlin-para-android-do-basico-ao-avancado",
                description: "Aprenda Kotlin para desenvolvimento de aplicativos Android do básico ao avançado.",
                price: 250.00,
                situation: Object.assign(new ProductSituation(), { name: "Disponível" }),
                category: Object.assign(new ProductCategory(), { name: "Curso de Programação" })
            }),

            Object.assign(new Product(), {
                name: "Curso de Redes de Computadores: Do Básico ao Avançado",
                slug: "curso-de-redes-de-computadores-do-basico-ao-avancado",
                description: "Aprenda sobre redes de computadores do básico ao avançado.",
                price: 300.00,
                situation: Object.assign(new ProductSituation(), { name: "Disponível" }),
                category: Object.assign(new ProductCategory(), { name: "Curso de Programação" })
            })
        ];

        for (const productData of products) {
            const existingProduct = await productRepository.findOneBy({ slug: productData.slug });

            if (existingProduct) {
                console.log(`Produto "${productData.name}" já cadastrado. Nenhuma alteração foi realizada.`);
                continue;
            }

            const category = await productCategoryRepository.findOneBy({ name: productData.category.name });
            const situation = await productSituationRepository.findOneBy({ name: productData.situation.name });

            if (!category || !situation) {
                console.log(`Produto "${productData.name}" não cadastrado: categoria "${productData.category.name}" ou situação "${productData.situation.name}" não encontrada.`);
                continue;
            }

            productData.category = category;
            productData.situation = situation;
            await productRepository.save(productData);
        }

        console.log("Seed concluído: Produtos foram cadastrados quando suas referências estavam disponíveis!!")
    }
}