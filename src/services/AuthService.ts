// Imrtando a entidade(tabela) -> Users
import { User } from "../entity/Users"

// Importando a conexão com o banco de dados
import { AppDataSource } from "../data-source";

import jwt from "jsonwebtoken";

import dotenv from "dotenv";

// Carregar as variáveis de ambiente do arquivo .env
dotenv.config();

// Classe responsável por realizar a autenticação do usuário
export class AuthService {
    private userRepository = AppDataSource.getRepository(User);

    /**
     * Método para autenticar um usuário com base no email e senha fornecidos.
     * @param email - O email do usuário.
     * @param password - A senha do usuário.
     * @returns Dados do usuário autenticado e token de acesso
     * @throws Error - Lança um erro se o email ou senha estiverem incorretos.
     */

    async login (email: string, password: string): Promise<{id: number, name: string, email: string, token: string}> {
        
        // Buscar o usuário no banco de dados pelo email que foi informado
        const user = await this.userRepository.findOneBy({ email });

        // Se o usuário não for encontrado, lançar um erro
        if (!user) {
            throw new Error("Usuário ou senha inválidos");
        }

        // Verificar se a senha fornecida corresponde à senha armazenada no banco de dados
        const isPasswordValid = await user.comparePassword(password);

        if (!isPasswordValid) {
            throw new Error("Usuário ou senha inválidos");
        }

        // O token inclui o TD do usuário e expira em 7 dias  
        const token = jwt.sign({id: user.id}, process.env.JWT_SECRET as string, { expiresIn: '7d' });
        
        // Retornar os dados do usuário autenticado e o token de acesso
        return {
            id: user.id,
            name: user.name,
            email: user.email,
            token
        }
    }
}
