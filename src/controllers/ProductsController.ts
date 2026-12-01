import express, {Request, Response} from "express";
import { AppDataSource } from "../data-source";
import { Product } from "../entity/Products";
import { PaginationService } from "../services/PaginationService";
import { DeepPartial, Not } from "typeorm";
import * as yup from "yup"; // Importando a biblioteca de validação de dados
import slugify from "slugify";

const router = express();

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

router.post("/products", async(req:Request, res:Response) => {
    try{
        const data = req.body;

        // Mesma coisa que foi usada no UsersController, mas com validação para os campos de produto
        const schema = yup.object().shape({
            name: yup.string()
                .required("O campo nome é obrigatório!")
                .min(3, "O nome deve ter no mínimo 3 caracteres!"),

            slug: yup
                .string()
                .required("O campo slug é obrigatório!")
                .min(3, "O slug deve ter no mínimo 3 caracteres!")
                .max(255, "O slug deve ter no máximo 255 caracteres!"),

            description: yup
                .string()
                .required("O campo descrição é obrigatório!")
                .min(10, "A descrição deverá ter pelo menos 10 caracteres!"),
              
            price: yup
                .number()
                .required("O campo preço é obrigatório!!!!!!")
                .positive("O preço deve ser um número positivo!")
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

        data.slug = slugify(data.name, { lower: true, strict: true });

        const productRepository = AppDataSource.getRepository(Product);

        // Verifica se já existe um produto com o mesmo nome, categoria e situação
        const existingProduct = await productRepository.findOne({
            where: {
               slug: data.slug
            }
        })

        if (existingProduct) {
            res.status(400).json({
                messagem: "Já existe um produto com esse nome, categoria e situação cadastrado no banco de dados!!",
            });
            return;
        }


        const newProduct = productRepository.create({
            slug: data.slug,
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

router.put("/products/:id", async(req:Request, res:Response) => {
    try{
        const id = Number(req.params.id);
        const data = req.body;

        // No campo, o usuário pode enviar, mas não é obrigatório, mas se for enviado, precisa ser válido
        const schema = yup.object().shape({
            name: yup.string()
                .min(3, "O nome deve ter no mínimo 3 caracteres!"),

            productCategoryId: yup.number()
                .integer("A categoria deve ser um número inteiro!")
                .positive("A categoria deve ser um número positivo!"),

            productSituationId: yup.number()
                .integer("A situação deve ser um número inteiro!")
                .positive("A situação deve ser um número positivo!"),
        });

        await schema.validate(data, { abortEarly: false });

        const { name, productCategoryId, productSituationId } = data;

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

        // Valores finais do produto depois da atualização
        const finalName = name !== undefined ? name : product.name;
        const finalCategoryId = productCategoryId !== undefined ? Number(productCategoryId) : product.category.id;
        const finalSituationId = productSituationId !== undefined ? Number(productSituationId) : product.situation.id;

        const existingProduct = await productRepository.findOne({
            where: {
                name: finalName,
                category: { id: finalCategoryId },
                situation: { id: finalSituationId },
                id: Not(id)  // Excluir o registro atual da verificação
            }
        })

        if (existingProduct) {
            res.status(400).json({
                messagem: "Já existe um produto com esse nome, categoria e situação cadastrado no banco de dados!!",
            });
            return;
        }


        const updateData: DeepPartial<Product> = {};

        if (name !== undefined) {
            updateData.name = name;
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