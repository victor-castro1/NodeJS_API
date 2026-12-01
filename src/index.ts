// Importando a Biblioteca Express
import express from "express";

// Importar variáveis de ambiente
import dotenv from "dotenv";

// Importar CORS (Biblioteca) -> define quais origens SÃO PERMITIDAS
// Ele define -> quais origens -> podem acessar os recursos da sua API
// Permite -> Conexão Externa
import cors from "cors";

// Carregando as variáveis do .env
dotenv.config()

// Acesso ao DataSource para inicialização explícita
import { AppDataSource } from "./data-source";

// Criando Aplicação Express
const app = express()

// Criação do Middleware -> para receber dados -> no corpo da requisição
// Começa a receber -> requisições externas.
app.use(express.json());

// Criação do Middleware para permitir requisição EXTERNA
app.use(cors())

// Incluir os controller
import TestConnectionController from "./controllers/TestConnectionController"
import AuthController from "./controllers/AuthController";
import SituationsController from "./controllers/SituationsController";
import ProductCategoriesController from "./controllers/ProductCategoriesController";
import ProductSituationsController from "./controllers/ProductSituationsController";
import ProductsController from "./controllers/ProductsController";
import UsersController from "./controllers/UsersController";


// Criando as rotas
app.use ('/', TestConnectionController)
app.use ('/', AuthController)
app.use ('/', SituationsController)
app.use ('/', ProductCategoriesController)
app.use ('/', ProductSituationsController)
app.use ('/', ProductsController)
app.use ('/', UsersController)

// Iniciar o servidor somente após conectar ao banco de dados
AppDataSource.initialize().then(() => {
    console.log("Conexão do Banco de Dados concluída!!! ");
    app.listen(process.env.PORT, () => {
        console.log(`Servidor iniciado na porta ${process.env.PORT}: http://localhost:${process.env.PORT}`)
    });
}).catch((error) => {
    console.error("Erro na conexão com o Banco de Dados!", error);
    process.exitCode = 1;
});