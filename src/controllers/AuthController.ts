// Importando as bibliotecas do Express 
import express, { Request, Response } from "express";

import { AuthService } from "../services/AuthService";

import * as yup from "yup";

// Importar a conexão com o banco de dados
import { AppDataSource } from "../data-source";

// Importar a entidade
import { User } from "../entity/Users";

// Importar a biblioteca para gerar a chave de recuperação de senha
import crypto from "crypto";

// Importar o nodemailer
import nodemailer from "nodemailer";

import { verifyToken } from "../middleware/authMiddleWare";

// Criando aplicação Express -> ROTAS
const router = express();

// Criar a rota para realizar Login
// Endereço para acessar a api através da aplicação com o verbo Post -> http://localhost:8000
// A aplicação externa deve indicar que está enviando dados em formato JSON -> Content-Type: application/json
// Dados em formato de Objeto 

/*
    "email": "usuario@example.com",
    "password": "0123456789ABCDEF"
*/

// Criar a rota POST - para realizar login
router.post("/", async (req: Request, res: Response) => {
    try {
        // Extrair ´´email´´ e ´´password´´ do corpo da requisição
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({
                message: "Email e senha são obrigatórios"
            });
            return;
        }

        // Criar uma instância do AuthService para realizar a autenticação
        const authService = new AuthService();

        // Chamar o método login do AuthService para autenticar o usuário
        const userData = await authService.login(email, password)

        res.status(200).json({
            message: "Login realizado com sucesso",
            user: userData
        });

    } catch (error: any) {
        // Retornar erro em caso de falha
        res.status(401).json({
            message: error.message || "Erro ao realizar login",
        });
    }
})

// Criar rota para validar token 
// Endereço para acessar a api através da aplicação com o verbo Post -> http://localhost:8000/validate-token
// Enviar o Bearer token do usuário logado, exemplo: Bearer <colocar-o-token-gerado-com-jwt>

router.get("/validate-token", verifyToken, async (req: Request, res: Response) => {
    res.status(200).json({
        message: "Token Inválido!!",
        userId: (req as any).user.id,
    });
})

// Criar a rota para cadastra o usuário
// Endereço para acessar a api através da aplicação com o verbo Post -> http://localhost:8000/new-users
// A aplicação externa deve indicar que está enviando dados em formato JSON -> Content-Type: application/json
// Dados em formato de Objeto

/*
    "name": "Adriano",
    "email": "adriano@baiao.com.br",
    "password": "0123456789ABCDEF",
    "situation": 1
*/

router.post("/new-users", verifyToken, async(req:Request, res:Response) => {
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

        // Criptografiar a senha do usuário -> para segurança
        // data.password = await bcrypt.hash(data.password, 10);

        // Criando -> novo usuário do registro
        const newUser = userRepository.create({
            name,
            email,
            password: data.password,
            situation: { id: Number(situationId) },
        });

        // Salvar registro novo -> Banco de Dados
        await userRepository.save(newUser);

        // Informar a resposta -> se o usuário foi cadastrado corretamente
        res.status(201).json({
            messagem: "Usuário cadastrado com sucesso!!",
            user: newUser,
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

// Criar a rota para recuperar a senha 
// Endereço para acessar a api através da aplicação com o verbo Post -> http://localhost:8000/recover-password
// A aplicação externa deve indicar que está enviando dados em formato JSON -> Content-Type: application/json
// Dados em formato de Objeto

/*
    "urlRecoverPassword": "http://localhost", 
    "email": "baiao@baiao.com.br"
*/

router.post("/recover-password", async (req: Request, res: Response) => {
    try {
        // Receber os dados do corpo da requisição
        var data = req.body;

        // Validar os dados recebidos utilizando o Yup
        const schema = yup.object().shape({

            // Validação do campo nome 
            urlRecoverPassword: yup.string()
                .required("A url é obrigatória!"),

            // Validação do campo e-mail
            email: yup.string()
                .required("O campo e-mail é obrigatório!")
                .email("Informe um e-mail válido!"),
        });

        // Validar os dados recebidos
        await schema.validate(data, { abortEarly: false });

        // Criar uma instância do repositório de usuários
        const userRepository = AppDataSource.getRepository(User);

        // Recuperar o registro do banco de dados com base no e-mail informado
        const user = await userRepository.findOneBy({
            email: data.email
        });

        if (!user) {
            res.status(400).json({
                message: "Usuário não encontrado!"
            });
            return;
        }

        // Gerar um token seguro de 64 caracteres para recuperação de senha
        user.recoveryPassword = crypto.randomBytes(32).toString("hex");

        // Salvar as alterações no banco de dados
        await userRepository.save(user);

        // Criar a variável com as credenciais do Servidor para enviar o e-mail
        const transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: Number(process.env.EMAIL_PORT),
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        // Criar a variável com o conteúdo do e-mail

        var message_content = {
            from: process.env.EMAIL_FROM,
            to: data.email,
            subject: "Recuperar Senha",
            text: `Prezado(a) ${user.name}

            Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.

            Clique ou copie o link para criar uma nova senha em nosso sistema:
            ${data.urlRecoverPassword}?email=${data.email}&key=${user.recoveryPassword}

            Esta mensagem foi enviada a você pela empresa ${process.env.APP}.

            Você está recebendo porque está cadastrado no banco de dados da empresa ${process.env.APP}.
            Nenhum e-mail enviado pela empresa ${process.env.APP} tem arquivos anexados ou solicita o preenchimento de senhas e informações cadastrais.`, // Conteúdo do e-mail somente texto

            html: `Prezado(a) ${user.name}<br><br>
            Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.<br><br>
            Clique no link para criar uma nova senha em nosso sistema:<br>
            <a href='${data.urlRecoverPassword}?email=${data.email}&key=${user.recoveryPassword}'>${data.urlRecoverPassword}?email=${data.email}&key=${user.recoveryPassword}</a><br><br>
            Esta mensagem foi enviada a você pela empresa ${process.env.APP}.<br><br>
            Você está recebendo porque está cadastrado no banco de dados da empresa ${process.env.APP}.<br>
            Nenhum e-mail enviado pela empresa ${process.env.APP} tem arquivos anexados ou solicita o preenchimento de senhas e informações cadastrais.` // Conteúdo do e-mail em HTML
        };

        transporter.sendMail(message_content, function (err) {
            if (err) {
                console.log("Erro ao enviar o email:", err),
                    res.status(200).json({
                        message: `Email não enviado, tente novamente ou contate ${process.env.EMAIL_ADM}!`,
                    });
                return;

            } else {

                // Retornar resposta de sucesso
                res.status(200).json({
                    message: "Email enviado! Verifique a sua caixa de entrada!",
                    urlRecoveryPassword: `${data.urlRecoverPassword}?email = ${data.email}& key=${user.recoveryPassword} `,
                });
                return;

            }
        });

        res.status(200).json({
            message: "Chave de recuperação de senha gerada com sucesso c/ link!",
            urlRecoveryPassword: `${data.urlRecoverPassword}?email = ${data.email}& key=${user.recoveryPassword} `,
            key: user.recoveryPassword,
        });
        return;

    } catch (error: any) {
        if (error instanceof yup.ValidationError) {
            // Retornar erro em caso de falha
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        res.status(500).json({
            message: "Erro ao editar a senha do usuário"
        })
    }
})

// Criar a rota para validar a chave recuperar a senha
// Endereço para acessar a api através da aplicação externa com o verbo POST: http://localhost:8080/validate-recover-password
// A aplicação externa deve indicar que está enviado os dados em formato de objeto: Content-Type: application/json
// Dados em formato de objeto
/*
{
    "recoverPassword": "chave-recuperar-senha",
    "email": "baiao@baiao.com.br"
}
*/

router.post("/validate-recover-password", async (req: Request, res: Response) => {
    try {
        // Receber os dados do corpo da requisição
        var data = req.body;

        // Validar os dados recebidos utilizando o Yup
        const schema = yup.object().shape({

            // Validação do campo nome 
            urlRecoverPassword: yup.string()
                .required("A chave é obrigatória!"),

            // Validação do campo e-mail
            email: yup.string()
                .required("O campo e-mail é obrigatório!")
                .email("Informe um e-mail válido!"),
        });

        // Validar os dados recebidos
        await schema.validate(data, { abortEarly: false });

        // Criar uma instância do repositório de usuários
        const userRepository = AppDataSource.getRepository(User);

        // Recuperar o registro do banco de dados com base no e-mail informado
        const user = await userRepository.findOneBy({
            email: data.email,
            recoveryPassword: data.recoveryPassword
        });

        if (!user) {
            res.status(404).json({
                message: "A chave recuperar senha não é válida!"
            });
            return;
        }

        res.status(200).json({
            message: "Chave de recuperação de senha é válida !",
        });
        return;

    } catch (error: any) {
        if (error instanceof yup.ValidationError) {
            // Retornar erro em caso de falha
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        res.status(500).json({
            message: "A chave recuperar senha não é válida!"
        })
    }
});

// Criar a rota para atualizar a senha
// Endereço para acessar a api através da aplicação externa com o verbo POST: http://localhost:8080/update-password
// A aplicação externa deve indicar que está enviado os dados em formato de objeto: Content-Type: application/json
// Dados em formato de objeto
/*
{
    "recoverPassword": "chave-recuperar-senha",
    "email": "baiao@baiao.com.br",
    "password": "123456"
}
*/

router.put("/update-password", async (req: Request, res: Response) => {
    try {
        // Receber os dados do corpo da requisição
        var data = req.body;

        // Validar os dados recebidos utilizando o Yup
        const schema = yup.object().shape({

            // Validação do campo nome 
            urlRecoverPassword: yup.string()
                .required("A chave é obrigatória!"),

            // Validação do campo e-mail
            email: yup.string()
                .required("O campo e-mail é obrigatório!")
                .email("Informe um e-mail válido!"),

            password: yup.string()
                .required("O campo senha é obrigatório!!!!!!")
                .min(12, "A senha deve ter no mínimo 12 caracteres para a segurança"),
        });

        // Validar os dados recebidos
        await schema.validate(data, { abortEarly: false });

        // Criar uma instância do repositório de usuários
        const userRepository = AppDataSource.getRepository(User);

        // Recuperar o registro do banco de dados com base no e-mail informado
        const user = await userRepository.findOneBy({
            email: data.email,
            recoveryPassword: data.recoveryPassword
        });

        if (!user) {
            res.status(404).json({
                message: "A chave recuperar senha não é válida!"
            });
            return;
        }

        // Atribuir o valor nulo para a coluna recoverPassword
        data.recoverPassword = null

        // Atualizar os dados do usuário 
        userRepository.merge(user, data)

        // Salvar as alterações no banco de dados
        await userRepository.save(user);

        // Retornar status de sucesso
        res.status(200).json({
            message: "Senha atualizada com sucesso!!"
        })
        return;


    } catch (error: any) {
        if (error instanceof yup.ValidationError) {
            // Retornar erro em caso de falha
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        res.status(500).json({
            message: "A chave recuperar senha não é válida!"
        })
    }
});

// Exportar a instrução da rota
export default router 