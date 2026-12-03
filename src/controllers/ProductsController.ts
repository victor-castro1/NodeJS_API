import express, {Request, Response} from "express";
import { AppDataSource } from "../data-source";
import { Product } from "../entity/Products";
import { PaginationService } from "../services/PaginationService";
import { DeepPartial, Not } from "typeorm";
import * as yup from "yup"; // Importando a biblioteca de validação de dados
import slugify from "slugify"; // Importando a biblioteca para gerar slugs

const router = express();

// Rota para listar os produtos.
// GET /products?page=1&limit=10
router.get("/products", async(req:Request, res:Response) => {
    try{
        const productRepository = AppDataSource.getRepository(Product);
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const result = await PaginationService.paginate(productRepository, page, limit, {id: "DESC"});

        res.status(200).json(result);
        return;

    } catch (error) {
        res.status(500).json({
            messagem : "Erro ao listar produto",
        })
        return;
    }
})

// Rota para visualizar um produto específico.
// GET /products/:id
router.get("/products/:id", async(req:Request, res:Response) => {
    try{
        const id = Number(req.params.id);
        const productRepository = AppDataSource.getRepository(Product);
        const product = await productRepository.findOneBy({ id })

        if (!product) {
            res.status(404).json({
                messagem: "Produto não encontrado!",
            });
            return
        }

        res.status(200).json(product);
        return

    } catch (error) {
        res.status(500).json({
            messagem : "Erro ao visualizar produto",
        })
        return
    }
})

// Rota para cadastrar um produto.
// Envie name, description, price, productCategoryId e productSituationId.
// Não envie slug: ele é gerado no servidor a partir de name e deve ser único.
// Se já existir um produto com o slug gerado, a API retorna erro.
/*
{
    "name": "Curso de programação",
    "description": "Curso completo de programação para iniciantes.",
    "price": 199.90,
    "productCategoryId": 1,
    "productSituationId": 1
}
*/
router.post("/products", async(req:Request, res:Response) => {
    try{
        const data = req.body;

        // Mesma coisa que foi usada no UsersController, mas com validação para os campos de produto
        const schema = yup.object().shape({
            name: yup.string()
                .required("O campo nome é obrigatório!")
                .min(3, "O nome deve ter no mínimo 3 caracteres!"),

            description: yup
                .string()
                .required("O campo descrição é obrigatório!")
                .min(10, "A descrição deverá ter pelo menos 10 caracteres!"),
              
            price: yup
                .number()
                .required("O campo preço é obrigatório!")
                .positive("O preço deve ser um número positivo!")
                .max(99999999.99, "O preço não pode ser maior que 99999999.99!")
                .typeError("O preço deve ser um número!")
                .test(
                    "is-decimal",
                    "O preço deve ter no máximo 2 casas decimais!",
                    (value) => 
                        /^\d+(\.\d{1,2})?$/.test(value?.toString() || "")
                ),

            productCategoryId: yup.number()
                .required("O campo categoria é obrigatório!")
                .integer("A categoria deve ser um número inteiro!")
                .positive("A categoria deve ser um número positivo!"),

            productSituationId: yup.number()
                .required("O campo situação é obrigatório!")
                .integer("A situação deve ser um número inteiro!")
                .positive("A situação deve ser um número positivo!"),
        });

        await schema.validate(data, { abortEarly: false });

        const { name, description, price, productCategoryId, productSituationId } = data;
        const slug = slugify(name, { lower: true, strict: true });

        if (!slug) {
            res.status(400).json({
                messagem: "Não foi possível gerar um slug válido para o produto.",
            });
            return;
        }

        const productRepository = AppDataSource.getRepository(Product);

        const existingProduct = await productRepository.findOne({
            where: { slug },
        });

        if (existingProduct) {
            res.status(400).json({
                messagem: "Já existe um produto com esse slug cadastrado!!",
            });
            return;
        }

        const newProduct = productRepository.create({
            name,
            slug,
            description,
            price,
            category: { id: Number(productCategoryId) },
            situation: { id: Number(productSituationId) },
        });

        await productRepository.save(newProduct);

        res.status(201).json({
            messagem: "Produto cadastrado com sucesso!!",
            product: newProduct,
        });

    }catch(error){
        if(error instanceof yup.ValidationError){
            res.status(400).json({
                messagem: error.errors,
            });
            return;
        }

        console.error(error);
        res.status(500).json({
            messagem: "Erro ao cadastrar produto!!",
        });
    }
})

// Rota para editar um produto.
// PUT /products/:id
// Envie os campos que deseja alterar: name, description, price,
// productCategoryId e/ou productSituationId.
// description e price são opcionais. Não envie slug: ele é recalculado
// a partir de name quando name mudar e deve ser único.
/*
{
    "name": "Curso avançado de programação",
    "description": "Curso completo de programação para alunos avançados.",
    "price": 249.90,
    "productCategoryId": 1,
    "productSituationId": 1
}
*/
router.put("/products/:id", async(req:Request, res:Response) => {
    try{
        const id = Number(req.params.id);
        const data = req.body;

        // No campo, o usuário pode enviar, mas não é obrigatório, mas se for enviado, precisa ser válido
        const schema = yup.object().shape({
            name: yup.string()
                .min(3, "O nome deve ter no mínimo 3 caracteres!"),

            description: yup.string()
                .min(10, "A descrição deverá ter pelo menos 10 caracteres!"),

            price: yup.number()
                .positive("O preço deve ser um número positivo!")
                .max(99999999.99, "O preço não pode ser maior que 99999999.99!")
                .typeError("O preço deve ser um número!")
                .test(
                    "is-decimal",
                    "O preço deve ter no máximo 2 casas decimais!",
                    (value) =>
                        value === undefined || /^\d+(\.\d{1,2})?$/.test(value.toString())
                ),

            productCategoryId: yup.number()
                .integer("A categoria deve ser um número inteiro!")
                .positive("A categoria deve ser um número positivo!"),

            productSituationId: yup.number()
                .integer("A situação deve ser um número inteiro!")
                .positive("A situação deve ser um número positivo!"),
        });

        await schema.validate(data, { abortEarly: false });

        const { name, description, price, productCategoryId, productSituationId } = data;

        const productRepository = AppDataSource.getRepository(Product);

        const product = await productRepository.findOne({
            where: { id },
            relations: { category: true, situation: true },
        });

        if (!product) {
            res.status(404).json({
                messagem: "Produto não encontrado!",
            });
            return
        }

        let slug = product.slug;
        if (name !== undefined) {
            slug = slugify(name, { lower: true, strict: true });
        }

        if (!slug) {
            res.status(400).json({
                messagem: "Não foi possível gerar um slug válido para o produto.",
            });
            return;
        }

        const existingProduct = await productRepository.findOne({
            where: {
                slug,
                id: Not(id),
            },
        });

        if (existingProduct) {
            res.status(400).json({
                messagem: "Já existe um produto com esse slug cadastrado!!",
            });
            return;
        }

        const updateData: DeepPartial<Product> = {};

        if (name !== undefined) {
            updateData.name = name;
            updateData.slug = slug;
        }
        if (description !== undefined) {
            updateData.description = description;
        }
        if (price !== undefined) {
            updateData.price = price;
        }
        if (productCategoryId !== undefined) {
            updateData.category = { id: Number(productCategoryId) };
        }
        if (productSituationId !== undefined) {
            updateData.situation = { id: Number(productSituationId) };
        }

        productRepository.merge(product, updateData);
        const updatedProduct = await productRepository.save(product);

        res.status(201).json({
            messagem: "Produto atualizado com sucesso!!",
            product: updatedProduct,
        });

    } catch (error) {
        if(error instanceof yup.ValidationError){
            res.status(400).json({
                messagem: error.errors,
            });
            return;
        }

        res.status(500).json({
            messagem: "Erro ao atualizar produto",
        });
        return
    }
})

// Rota para apagar um produto.
// DELETE /products/:id
router.delete("/products/:id", async(req:Request, res:Response) => {
    try{
        const id = Number(req.params.id);
        const productRepository = AppDataSource.getRepository(Product);
        const product = await productRepository.findOneBy({ id });

        if (!product) {
            res.status(404).json({
                messagem: "Produto não encontrado!",
            });
            return
        }

        await productRepository.remove(product);

        res.status(201).json({
            messagem: "Produto removido com sucesso!!",
        });

    } catch (error) {
        res.status(500).json({
            messagem: "Erro ao excluir produto",
        });
        return
    }
})

export default router