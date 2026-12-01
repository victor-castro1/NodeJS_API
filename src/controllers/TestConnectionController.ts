// Importando as bibliotecas do Express 
import express, {Request, Response} from "express";

// Criando aplicação Express -> ROTAS
const router = express();

// Criar a rota GET - Principal
router.get("/test-connection", (req:Request, res:Response) => {
    res.status(200).json({
        message: "Conexão da API realizada com sucesso!!!"
        
    })
})

// Exportar a instrução da rota
export default router 