// Importar o express para definir os tipos de Request, Response e NextFunction
import { Request, Response, NextFunction } from "express";

// Importar a biblioteca jsonwebtoken para verificar/manipular o token JWT
import jwt from "jsonwebtoken";

// Importar a biblioteca dotenv para carregar variáveis de ambiente do arquivo .env
import dotenv from "dotenv";

// Carregar variáveis de ambiente do arquivo .env
dotenv.config();

// Criar Interface Request para receber o id do usuário
interface Auth extends Request {
    user?: {id: number}; 
}

/**
 * Middleware para validar o token de autenticação JWT em requisições protegidas.
 * @param req - Objeto de requisição do Express.
 * @param res - Objeto de resposta do Express.
 * @param next - Função para passar o controle para o próximo middleware.
 */

export function verifyToken(req: Auth, res: Response, next: NextFunction): void {

    // Obter o token do cabeçalho Authorization da requisição
    const authHeader = req.headers.authorization;

    // Verificar se o cabeçalho contém o token
    if (!authHeader) {
        res.status(401).json({
            messagem: "Token inválido ou expirado!" 
        });
        return;
    }
    
    // Separar o token do prefixo "Bearer"
    // Requisição: "bearer asfadmfkdmfksdfsdfksdfks"
    const [bearer, token] = authHeader.split(" ");

    // Verificar se o token foi fornecido corretamente
    if (!token || bearer.toLocaleLowerCase() !== "bearer") {
        res.status(401).json({
            messagem: "Token inválido!"
        });
        return;
    }

    try {
        // Verificar e decodificar o token 
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {id: number};

        // Atribuir o ID do usuário autenticado à requisição para uso posterior 
        req.user = { id: decoded.id };

        // Passa o controle para a próxima função na porta
        next();

    } catch (error) {
        res.status(401).json({
            messagem: "Token inválido ou expirado!",
        });
    }
} 