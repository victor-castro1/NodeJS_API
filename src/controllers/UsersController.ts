import express, {Request, Response} from "express";
import { AppDataSource } from "../data-source";
import { User } from "../entity/Users";
import { PaginationService } from "../services/PaginationService";
import { DeepPartial, Not } from "typeorm";
import * as yup from "yup"; // Importando a biblioteca de validação de dados

const router = express();

router.get("/users", async(req:Request, res:Response) => {
    try{
        const userRepository = AppDataSource.getRepository(User);
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const result = await PaginationService.paginate(userRepository, page, limit, {id: "DESC"});

        res.status(200).json(result);
        return;

    } catch (error) {
        res.status(500).json({
            messagem : "Erro ao listar usuário",
        })
        return;
    }
})

router.get("/users/:id", async(req:Request, res:Response) => {
    try{
        const id = Number(req.params.id);
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id });

        if (!user) {
            res.status(404).json({
                messagem: "Usuário não encontrado!",
            });
            return
        }

        res.status(200).json(user);
        return

    } catch (error) {
        res.status(500).json({
            messagem : "Erro ao visualizar usuário",
        })
        return
    }
})

router.post("/users", async(req:Request, res:Response) => {
    try{
        const data = req.body;

        // Para fazer o teste, utilize o Postman ou Insomnia, e envie um JSON no corpo da requisição
        // fica bem mais fácil para testar
        const schema = yup.object().shape({
            // Validação do campo nome 
            name: yup.string()
                .required("O campo nome é obrigatório!")
                .min(3, "O nome deve ter no mínimo 3 caracteres!"),

            // Validação do campo e-mail
            email: yup.string()
                .required("O campo e-mail é obrigatório!")
                .email("Informe um e-mail válido!"),
            
            // Validação do campo situação 
            situationId: yup.number()
                .required("O campo situação é obrigatório!")
                .integer("A situação deve ser um número inteiro!")
                .positive("A situação deve ser um número positivo!"),
        });

        await schema.validate(data, { abortEarly: false });

        const { name, email, situationId } = data;

        const userRepository = AppDataSource.getRepository(User);

        // Verifica se já existe um usuário com o mesmo e-mail
        const existingUser = await userRepository.findOne({
            where: { email }
        })

        if (existingUser) {
            res.status(400).json({
                messagem: "Já existe um usuário com esse e-mail cadastrado no banco de dados!!",
            });
            return;
        }

        const newUser = userRepository.create({
            name,
            email,
            situation: { id: Number(situationId) },
        });

        await userRepository.save(newUser);

        res.status(201).json({
            messagem: "Usuário cadastrado com sucesso!!",
            user: newUser,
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
            messagem: "Erro ao cadastrar usuário!!",
        });
    }
})

router.put("/users/:id", async(req:Request, res:Response) => {
    try{
        const id = Number(req.params.id);
        const data = req.body;

        // Tem a mesma processo que o POST, mas sem a obrigatoriedade de enviar os campos
        const schema = yup.object().shape({

            name: yup.string()
                .min(3, "O nome deve ter no mínimo 3 caracteres!"),

            email: yup.string()
                .email("Informe um e-mail válido!"),

            situationId: yup.number()
                .integer("A situação deve ser um número inteiro!")
                .positive("A situação deve ser um número positivo!"),
        });

        await schema.validate(data, { abortEarly: false });

        const { name, email, situationId } = data;

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id });

        if (!user) {
            res.status(404).json({
                messagem: "Usuário não encontrado!",
            });
            return
        }

        if (email !== undefined) {
            const existingUser = await userRepository.findOne({
                where: {
                    email,
                    id: Not(id)  // Excluir o registro atual da verificação
                }
            })

            if (existingUser) {
                res.status(400).json({
                    messagem: "Já existe um usuário com esse e-mail cadastrado no banco de dados!!",
                });
                return;
            }
        }


        const updateData: DeepPartial<User> = {};

        if (name !== undefined) {
            updateData.name = name;
        }
        if (email !== undefined) {
            updateData.email = email;
        }
        if (situationId !== undefined) {
            updateData.situation = { id: Number(situationId) };
        }

        userRepository.merge(user, updateData);
        const updatedUser = await userRepository.save(user);

        res.status(201).json({
            messagem: "Usuário atualizado com sucesso!!",
            user: updatedUser,
        });

    } catch (error) {
        if(error instanceof yup.ValidationError){
            res.status(400).json({
                messagem: error.errors,
            });
            return;
        }

        res.status(500).json({
            messagem: "Erro ao atualizar usuário",
        });
        return
    }
})

router.delete("/users/:id", async(req:Request, res:Response) => {
    try{
        const id = Number(req.params.id);
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id });

        if (!user) {
            res.status(404).json({
                messagem: "Usuário não encontrado!",
            });
            return
        }

        await userRepository.remove(user);

        res.status(201).json({
            messagem: "Usuário removido com sucesso!!",
        });

    } catch (error) {
        res.status(500).json({
            messagem: "Erro ao excluir usuário",
        });
        return
    }
})

export default router