// Importar a conexão com o banco de dados
import { DataSource } from "typeorm"

// Importando a entidade(tabela) -> Users
import { User } from "../entity/Users"

// Importando a Entidade(tabela) -> Situations
import { Situation } from "../entity/Situations"

// Importando biblioteca para criptografar a senha do usuário
import bcrypt from "bcryptjs"

export default class CreateUsersSeeds {

    // Função Pública -> que vai conectar com o banco de dados e retornar uma promessa
    public async run (dataSource: DataSource): Promise<void> {

        // Verificar -> Caso a tabela esteja iniciando ou não
        console.log("Iniciando o seed para a tabela 'User'...")

        // Obter repositório da entidades: 1. User e 2. Situation
        const userRepository = dataSource.getRepository(User);              // Minha chave primária (PK)
        const situationRepository = dataSource.getRepository(Situation);    // Minha chave secundária (FK) dentro de User
    
        // Verificar se já tem registros -> contando-os dentro do repositório 
        const existingCount = await userRepository.count()

        if (existingCount >= 1) {
            console.log("A tabela 'users' já possui dados. Nenhuma alteração foi realizada!");
            return;
        }

        const users = [
            {
                id: 1, 
                name: "Juninho", 
                email: "juninho@example.com", 
                password: await bcrypt.hash("0123456789ABCDEF", 10),
                situationName: "Ativo"
            },

            {
                id: 2, 
                name: "ETZAO",
                email: "etzao@example.com", 
                password: await bcrypt.hash("0123456789ABCDEF", 10), 
                situationName: "Pendente"
            },
        ]

        // Vai passar por cada registro de arrays da lista 'users'
        for (const userData of users) {
            const situation = await situationRepository.findOneBy({ nameSituation: userData.situationName });

            // Verificar se encontrou alguma situação no banco de dados
            if (!situation) {
                console.log(`Usuário "${userData.name}" não cadastrado: situação "${userData.situationName}" não encontrada.`);
                continue;
            }

            // Criará o usuário com sucesso -> caso tenha passado pelo if de cima   
            const user = userRepository.create({
                name: userData.name,
                email: userData.email,
                password: userData.password,
                situation,
            });

            // Depois os registros são salvos no banco de dados
            await userRepository.save(user);
        }

        // Informa a operação final
        console.log("Seed concluído: Usuários foram cadastrados quando suas situações estavam disponíveis!!")
    }
}