// Importando as bibliotecas do Express 
import express, {Request, Response} from "express";
import { AppDataSource } from "../data-source";
import { Situation } from "../entity/Situations";
import { PaginationService } from "../services/PaginationService";
import * as yup from "yup"; // Importando a biblioteca de validação de dados
import { Not } from "typeorm";

// Criando aplicação Express -> ROTAS
const router = express();

// Criar a Lista
router.get("/situations", async(req:Request, res:Response) => {
    try{

        // Obter o repositório da entidade Situation
        const situationRepository = AppDataSource.getRepository(Situation);

        // Receber o número da página e definir página 1 como padrão
        const page = Number(req.query.page) || 1;

        // Definir o limite de registros 
        const limit = Number(req.query.limit) || 10;

        const result = await PaginationService.paginate(situationRepository, page, limit, {id: "DESC"});

        // Retornar a resposta com os dados e informações da paginação
        res.status(200).json(result);
        return;

    } catch (error) {
        res.status(500).json({
            messagem : "Erro ao listar situação",
        })
        return;
    }
})

// Criar a Visualização do item cadastrado em situação
router.get("/situations/:id", async(req:Request, res:Response) => {
    try{

        const id = Number(req.params.id); // Converte um "texto" -> para um valor NUMÉRICO real

        const situationRepository = AppDataSource.getRepository(Situation);
        
        const situation = await situationRepository.findOneBy({ id }) 

        if (!situation) {
            res.status(404).json({ 
                messagem: "Situação não encontrada!",
            });
            return
        }

        res.status(200).json(situation);
        return

    } catch (error) {
        res.status(500).json({
            messagem : "Erro ao visualizar situação",
        })
        return
    }
})

// Cadastro do item no banco de dados
router.post("/situations", async(req:Request, res: Response) => {
    
    try{
        var data = req.body;

        const schema = yup.object().shape({
            nameSituation: yup.string()
                .required("O campo do nome deve ser obrigatório !!!!!!!!!")
                .min(3, "o campo do nome deve ter no mínimo 3 caracteres !!!!")
        });

        await schema.validate(data, { abortEarly: false });

        const situationRepository = AppDataSource.getRepository(Situation);

        // Aqui ele verifica se já existe uma situação com o mesmo nome no banco de dados :)
        const existingSituation = await situationRepository.findOne({
            where: { nameSituation: data.nameSituation }
        })

        if(existingSituation){
            res.status(400).json({
                messagem: "Já existe uma situação com esse nome cadastrada no banco de dados!!",
            });
            return;
        }

        const newSituation = situationRepository.create(data);

        await situationRepository.save(newSituation);

        res.status(201).json({
            messagem: "Situação cadastrada com sucesso!!",
            situation: newSituation,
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
            messagem: "Erro ao cadastrar situação!!",
        });
    }
})

// Faz a atualização do item cadastrado
router.put("/situations/:id", async(req:Request, res:Response) => {
    try{

        const id = Number(req.params.id); // Converte um "texto" -> para um valor NUMÉRICO real

        var data = req.body;

        const schema = yup.object().shape({
            nameSituation: yup.string()
                .required("O campo do nome deve ser obrigatório !!!!!!!!!")
                .min(3, "o campo do nome deve ter no mínimo 3 caracteres !!!!")
        });

        await schema.validate(data, { abortEarly: false });

        const situationRepository = AppDataSource.getRepository(Situation);
        
        const situation = await situationRepository.findOneBy({ id }) 

        if (!situation) {
            res.status(404).json({ 
                messagem: "Situação não encontrada!",
            });
            return
        }

        const existingSituation = await situationRepository.findOne({
            where: { 
                nameSituation: data.nameSituation,
                id: Not(id)  // Excluir o registro atual da verificação
            }
        })

        if (existingSituation) {
            res.status(400).json({
                messagem: "Já existe uma situação com esse nome cadastrada no banco de dados!!",
            });
            return;
        }

        // Atualiza dados da situação
        situationRepository.merge(situation, data)

        // Salvar as alterções dos dados
        const updateSituation = await situationRepository.save(situation)

        res.status(201).json({
            messagem: "Situação atualizada com sucesso!!",
            situation: updateSituation,
        });

    } catch (error) {
        if(error instanceof yup.ValidationError){
            res.status(400).json({
                messagem: error.errors,
            });
            return;

        }

        res.status(500).json({
            messagem : "Erro ao atualizar a situação",
        })

    }
})

// Remove o item cadastrado no Banco de Dados
router.delete("/situations/:id", async(req:Request, res:Response) => {
    try{

        const id = Number(req.params.id); // Converte um "texto" -> para um valor NUMÉRICO real

        const situationRepository = AppDataSource.getRepository(Situation);
        
        const situation = await situationRepository.findOneBy({ id }) 

        if (!situation) {
            res.status(404).json({ 
                messagem: "Situação não encontrada!",
            });
            return
        }

        // Remover os dados direto do Banco de dados
        await situationRepository.remove(situation)

        res.status(201).json({
            messagem: "Situação removida com sucesso!!",
        });

    } catch (error) {
        res.status(500).json({
            messagem : "Erro ao atualizar a situação",
        })
        return
    }
})

// Exportar a instrução da rota
export default router 