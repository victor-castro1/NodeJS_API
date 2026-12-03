// Importando as bibliotecas do Express 
import express, {Request, Response} from "express";

import { AuthService } from "../services/AuthService";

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
router.post("/", async (req:Request, res:Response) => {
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

// Exportar a instrução da rota
export default router 