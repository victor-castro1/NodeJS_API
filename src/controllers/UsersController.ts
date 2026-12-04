// Importar a biblioteca Express
import express, {Request, Response} from "express";

// Importar a conexão com o banco de dados
import { AppDataSource } from "../data-source";

// Importar a entidade
import { User } from "../entity/Users";

// Importar o serviço de paginação
import { PaginationService } from "../services/PaginationService";

import { DeepPartial } from "typeorm";

// Importando biblioteca "Not" -> como restrição -> para ignorar o próprio ID na consulta
import { Not } from "typeorm";

// Importar a biblioteca para conseguir validar os dados -> cadastrar (POST) e editar (PUT)
import * as yup from "yup"; 

// Importar a biblioteca para criptografar a senha do usuário
import bcrypt from "bcryptjs";

// Importar o middleware de autenticação
import { verifyToken } from "../middleware/authMiddleWare";

const router = express();

// Criar a rota -> Listar os usuários
// Endereço para acessar a API <> atráves da aplicação Externa c/ GET: url -> http://localhost:8080/users?page=1&limit=10
router.get("/users", verifyToken, async(req:Request, res:Response) => {
    try{

        // Obter o repositório da entidade User
        const userRepository = AppDataSource.getRepository(User);

        // Receber o número da página e definir página 1 -> Como padrão
        const page = Number(req.query.page) || 1;

        // Definir o limite registros por página
        const limit = Number(req.query.limit) || 10;

        // Usar o serviço de paginação
        const result = await PaginationService.paginate(userRepository, page, limit, {id: "DESC"}, { situation: true });

        // Retornar RESPOSTA com dados (200) + Informações da paginação
        res.status(200).json(result);
        return;


    // Retornar o servidor em caso de FALHAR
    } catch (error) {
        res.status(500).json({
            messagem : "Erro ao listar usuário",
        })
        return;
    }
})

// Rota para visualizar um usuário ESPECÍFICO
// Endereço para acessar a api no POSTMAN -> url -> http://localhost:8080/users/:id
router.get("/users/:id", verifyToken, async(req:Request, res:Response) => {
    try{

        // Obter o ID do usuário -> a partir dos parâmetros da requisição
        const id = Number(req.params.id);

        // Obter o repositório da entidade User
        const userRepository = AppDataSource.getRepository(User);

        // Buscar o usuário no Banco de DADOS -> pelo ID
        const user = await userRepository.findOne({ 
            relations: { situation: true },
            where: {id} 
        });

        // Verificar se o usuário -> Foi encontrado ou não
        if (!user) {
            res.status(404).json({
                messagem: "Usuário não encontrado!",
            });
            return
        }

        // Retornar o usuário ENCONTRADO (Caso se for encontrado)
        res.status(200).json(user);
        return

    // Retorna erro -> (Caso se falhar em alguma coisa)
    } catch (error) {
        res.status(500).json({
            messagem : "Erro ao visualizar usuário",
        })
        return
    }
})

// Criar a rota -> CADASTRAR usuário

// Endereço para acessar a API -> através de aplicação externa c/ Postman e (POST). URL: http://localhost:8080/users
// Aplicação Externa -> Enviar dados -> formato de objeto: Content-Type: application/json
// Dados formatos -> objetos

/*
{
    "name": "Bob Esponja",
    "email": "bob_esponja@hotmail.com",
    "password": "0123456789ABCDEF",
    "situationId": 1
}
*/


router.post("/users", verifyToken, async(req:Request, res:Response) => {
    try {

        // Receber os dados enviados -> no corpo da requisição
        const data = req.body;

        // Validar os dados utilizando o yup
        // Para fazer o teste, utilize o Postman ou Insomnia, e envie um JSON no corpo da requisição
        const schema = yup.object().shape({

            // Validação do campo nome 
            name: yup.string()
                .required("O campo nome é obrigatório!")
                .min(3, "O nome deve ter no mínimo 3 caracteres!"),

            // Validação do campo e-mail
            email: yup.string()
                .required("O campo e-mail é obrigatório!")
                .email("Informe um e-mail válido!"),

            // Validação do campo senha 
            password: yup.string()
                .required("O campo senha é obrigatório!!!!!!")
                .min(12, "A senha deve ter no mínimo 12 caracteres para a segurança"),
            
            // Validação do campo situação 
            situationId: yup.number()
                .required("O campo situação é obrigatório!")
                .integer("A situação deve ser um número inteiro!")
                .positive("A situação deve ser um número positivo!"),
        });

        await schema.validate(data, { abortEarly: false });

        const { name, email, password, situationId } = data;

        const userRepository = AppDataSource.getRepository(User);

        // Recuperar o registro do banco de dados com o valor da coluna e-mail
        const existingUser = await userRepository.findOne({
            where: { email }
        })

        // Verifique se já existe o usuário com o mesmo e-mail
        if (existingUser) {
            res.status(400).json({
                messagem: "Já existe um usuário com esse e-mail cadastrado no banco de dados!!",
            });
            return;
        }

        const passwordHash = await bcrypt.hash(password, 10);

        // Criando -> novo usuário do registro
        const newUser = userRepository.create({
            name,
            email,
            password: passwordHash,
            situation: { id: Number(situationId) },
        });

        // A senha já está criptografada; evitar aplicar novamente o hook de hash da entidade.
        await userRepository.save(newUser, { listeners: false });

        const { password: _password, ...userWithoutPassword } = newUser;

        // Informar a resposta -> se o usuário foi cadastrado corretamente
        res.status(201).json({
            messagem: "Usuário cadastrado com sucesso!!",
            user: userWithoutPassword,
        });

    // Retornar erro -> DE VALIDAÇÃO    
    }catch(error){
        if(error instanceof yup.ValidationError){
            res.status(400).json({
                messagem: error.errors,
            });
            return;
        }

        // Retornar erro -> caso usuário nçao foi cadastrado adequadamente ou não
        console.error(error);
        res.status(500).json({
            messagem: "Erro ao cadastrar usuário!!",
        });
    }
})


// Rota para alterar somente a senha de um usuário.
// PUT /users-password/:id
/*
{
    "password": "0123456789ABCDEF"
}
*/
router.put("/users-password/:id", verifyToken, async(req:Request, res:Response) => {
    try {

        // Obter o ID do usuário -> a partir dos parâmetros da requisição
        const id = Number(req.params.id);

        // Receber os dados enviados -> no corpo da requisição
        const data = req.body;

        // Validar os dados utilizando o yup
        const schema = yup.object().shape({
            password: yup.string()
                .required("O campo nova senha é obrigatório!")
                .min(12, "A senha deve ter no mínimo 12 caracteres para a segurança"),
        });

        // Validar os dados -> se passaram pela validação
        await schema.validate(data, { abortEarly: false });

        // Obter os dados do corpo da requisição
        const { password } = data;

        // Obter o repositório da entidade User
        const userRepository = AppDataSource.getRepository(User);

        // Buscar o usuário no Banco de Dados pelo ID
        const user = await userRepository.findOneBy({ id });

        // Verificar se o usuário foi encontrado
        if (!user) {
            res.status(404).json({
                messagem: "Usuário não encontrado!",
            });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        userRepository.merge(user, { password: hashedPassword });

        // A senha já está criptografada; evitar aplicar novamente o hook de hash da entidade.
        const updatedUser = await userRepository.save(user, { listeners: false });
        const { password: _password, ...userWithoutPassword } = updatedUser;

        res.status(200).json({
            messagem: "Senha do usuário atualizada com sucesso!!",
            user: userWithoutPassword
        });
        
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                messagem: error.errors,
            });
            return;
        }

        console.error(error);
        res.status(500).json({
            messagem: "Erro ao atualizar senha do usuário",
        });
    }
});


// Criação da rota -> EDITAR usuário

// Endereço para acessar API via Aplicação Externa // Postman c/ PUT -> http://localhost:8080/users/:id
// Aplicação externa deve indicar o formato do objeto dos DADOS -> Content-Type: application/json
// Dados com formatos do objeto

/*
{
    "name": "Kakakaka",
    "email": "kakakaka@hotmail.com",
    "situationId": 1
}
*/

router.put("/users/:id", verifyToken, async(req:Request, res:Response) => {
    try {

        // Obter o id da situação -> dos parâmetros da requisição
        const id = Number(req.params.id);

        // Receber os dados enviados pelo corpo da requisição
        const data = req.body;

        // Validar os dados -> Utilizando o YUP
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

        // Verificar -> se os dados passaram pela VALIDAÇÃO
        await schema.validate(data, { abortEarly: false });

        const { name, email, situationId } = data;

        const userRepository = AppDataSource.getRepository(User);

        // Buscar o usuário no Banco de Dados pelo ID
        const user = await userRepository.findOneBy({ id });

        // Verificar se o usuário foir encontrado
        if (!user) {
            res.status(404).json({
                messagem: "Usuário não encontrado!",
            });
            return
        }

        // Aqui impede que o usuário -> fique com um e-mail já cadastro no sistema (utilizado por outro usuário)
        if (email !== undefined) {
            const existingUser = await userRepository.findOne({
                where: {
                    email: data.email,
                    id: Not(id)  // Excluir o registro atual da verificação
                }
            })

            // Caso achar alguém já com e-mail -> Retorna 400 (Indicando que já tem)
            if (existingUser) {
                res.status(400).json({
                    messagem: "Já existe um usuário com esse e-mail cadastrado no banco de dados!!",
                });
                return;
            }
        }

        // Monta só os campos que o -> USUÁRIO ENVIOU

        // O DeepPartial deixa alguns campos como opcionais -> e não como todos OBRIGATÓRIOS
        
        // S/ DeepPartial -> User COMPLETO e Obrigatório
        // C/ DeepPartil -> Alguns campos do User podem ser completos e outros podem ser opcionais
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


        // Atualizar os dados do usuário
        userRepository.merge(user, updateData);

        // Salvar as alterações no banco de dados
        const updatedUser = await userRepository.save(user);
        const { password: _password, ...userWithoutPassword } = updatedUser;

        // Retornar resposta de sucesso
        res.status(201).json({
            messagem: "Usuário atualizado com sucesso!!",
            user: userWithoutPassword,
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


// Criar a rota -> APAGAR/DELETAR O usuário
// Endereço para acessar a API através da aplicação externa c/ verbo no Postman -> http://localhost:8080/users/:id

router.delete("/users/:id", verifyToken, async(req:Request, res:Response) => {
    try {

        // Obter o id do usuário -> a partir dos parâmetros da requisição
        const id = Number(req.params.id);

        // Obter o repositório da entidade User
        const userRepository = AppDataSource.getRepository(User);

        // Buscar pelo id do usuário , o próprio usuário no Banco de Dados
        const user = await userRepository.findOneBy({ id });

        // Caso não for encontrado o usuário -> retornar HTTP 404 de não encontrado
        if (!user) {
            res.status(404).json({
                messagem: "Usuário não encontrado!",
            });
            return
        }

        // Remover o usuário do Banco de Dados
        await userRepository.remove(user);

        // Retornar a resposta com HTTP 201 -> como bem-sucedido
        res.status(201).json({
            messagem: "Usuário removido com sucesso!!",
        });

    // Caso não consiga excluir o usuário -> HTTP 500 (Erro de servidor) -> informando a falha ao excluí-lo    
    } catch (error) {
        res.status(500).json({
            messagem: "Erro ao excluir usuário",
        });
        return
    }
})

// Exportar a instrução que está dentro da constante router
export default router