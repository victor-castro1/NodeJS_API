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

        const message_content = {
            from: process.env.EMAIL_FROM,
            to: data.email,
            subject: "Recuperar Senha",
            text: `Prezando(a) ${user.name} \n\n
            Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.\n\n
            Clique ou copie o link para criar uma nova senha em nosso sistema:
            ${data.urlRecoverPassword}?email=${data.email}&key=${user.recoveryPassword}\n\n
            Esta mensagem foi enviada a você pela empresa ${process.env.APP}.\n\n
            Você está recebendo porque está cadastrado no banco de dados da empresa ${process.env.APP}.
            Nenhum e-mail enviado pela empresa ${process.env.APP} tem arquivos anexados ou solicita
            o preenchimento de senhas e informações cadastrais.\n\n`, // Conteúdo do e-mail somente texto
            html: `Prezado(a) ${user.name} <br><br>
            Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.<br><br>
            Clique no link para criar uma nova senha em nosso sistema:
            <a href='${data.urlRecoverPassword}?email=${data.email}&key=${user.recoveryPassword}'>${data.urlRecoverPassword}?email=${data.email}
            Esta mensagem foi enviada a você pela empresa ${process.env.APP}.<br><br>Você está recebendo porque está cadastrado no banco de
            Nenhum e-mail enviado pela empresa ${process.env.APP} tem arquivos anexados ou solicita o preenchimento de senhas e informações",
        }

        transporter.sendMail(message_content, function (err) {
            if (err) {
                console.log("Erro ao enviar o email:", err),
                    res.status(200).json({
                        message: `Email não enviado, tente novamente ou contate ${ process.env.EMAIL_ADM }!`,
                    });
                return;
                
            } else {

                // Retornar resposta de sucesso
                res.status(200).json({
                    message: "Email enviado! Verifique a sua caixa de entrada!",
                    urlRecoveryPassword: `${ data.urlRecoverPassword }?email = ${ data.email }& key=${ user.recoveryPassword } `,
                });
                return;

            }
        });

        res.status(200).json({
            message: "Chave de recuperação de senha gerada com sucesso c/ link!",
            urlRecoveryPassword: `${ data.urlRecoverPassword }?email = ${ data.email }& key=${ user.recoveryPassword } `,
            key: user.recoveryPassword,
        });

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

// Exportar a instrução da rota
export default router 