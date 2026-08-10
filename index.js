/* 
Instale as bibliotecas e o cliente de API:
npm init
npm i express
Procure pela extensão RapidAPI Client no VSCode.
*/
// Para executar a API no terminal: node index.js
// Link para testar a API: http://localhost:3000/rota
const express = require("express")
const app = express()
const port = 3000
app.use(express.json()) // configura API para usar JSON.
const fs = require('fs') // importa leitura e escrita de arquivos.
const path = require('path')

const ARQUIVO_BD = path.join(__dirname, 'filmes.json')

// Erro com status HTTP e mensagem segura para o cliente.
class ErroHttp extends Error {
    constructor(status, mensagem, causa) {
        super(mensagem)
        this.name = 'ErroHttp'
        this.status = status
        if (causa) {
            this.cause = causa
        }
    }
}

function lerBd() {
    let conteudo
    try {
        conteudo = fs.readFileSync(ARQUIVO_BD, 'utf8')
    } catch (error) {
        if (error.code === 'ENOENT') {
            return []
        }
        throw new ErroHttp(500, "Não foi possível ler o banco de dados", error)
    }

    let bd
    try {
        bd = JSON.parse(conteudo)
    } catch (error) {
        throw new ErroHttp(500, "Banco de dados corrompido: JSON inválido", error)
    }

    if (!Array.isArray(bd)) {
        throw new ErroHttp(500, "Banco de dados corrompido: era esperada uma lista de filmes")
    }
    return bd
}

function escreverBd(bd) {
    const temporario = ARQUIVO_BD + '.tmp'
    try {
        fs.writeFileSync(temporario, JSON.stringify(bd, null, 2))
        fs.renameSync(temporario, ARQUIVO_BD)
    } catch (error) {
        try {
            fs.unlinkSync(temporario)
        } catch (erroLimpeza) {
            if (erroLimpeza.code !== 'ENOENT') {
                console.error("Falha ao remover arquivo temporário do banco de dados:", erroLimpeza)
            }
        }
        throw new ErroHttp(500, "Não foi possível gravar no banco de dados", error)
    }
}

// Encaminha qualquer erro do handler para o middleware central de erros.
function rota(handler) {
    return (req, res, next) => {
        try {
            handler(req, res, next)
        } catch (error) {
            next(error)
        }
    }
}

app.get("/filmes", rota((req, res) => {
    const bd = lerBd()
    res.status(200).json({resposta: bd})
}))
app.get("/filmes/genero/:genero", rota((req, res) => {
    const genero = req.params.genero
    const bd = lerBd()
    const filmes = bd.filter((filme) => filme.genero == genero)
    if (filmes.length == 0) {
        throw new ErroHttp(404, "Genero de filme não encontrado")
    }
    res.status(200).json({resposta: filmes})
}))
app.get("/filmes/:id", rota((req, res) => {
    const id = req.params.id
    const bd = lerBd()
    const filme_encontrado = bd.find((filme) => filme.id == id)
    if (!filme_encontrado) {
        throw new ErroHttp(404, "filme não encontrado no bd")
    }
    res.status(200).json({resposta: filme_encontrado})
}))
app.post("/filmes", rota((req, res) => {
    const filme = req.body
    if (!filme || typeof filme !== 'object' || Array.isArray(filme)) {
        throw new ErroHttp(400, "Corpo da requisição deve ser um objeto de filme")
    }
    if (filme.id === undefined || filme.id === null || filme.id === '') {
        throw new ErroHttp(400, "Campo 'id' é obrigatório")
    }
    const bd = lerBd()
    if (bd.some((existente) => existente.id == filme.id)) {
        throw new ErroHttp(409, "Já existe um filme com esse id")
    }
    bd.push(filme)
    escreverBd(bd)
    res.status(201).json({resposta: "filme cadastrada com sucesso!!"})
}))
app.delete("/filmes/:id", rota((req, res) => {
    const id = req.params.id
    const bd = lerBd()
    const indicefilmes = bd.findIndex((filme) => filme.id == id)
    if (indicefilmes == -1) {
        throw new ErroHttp(404, "Erro ao excluir, filme não exites")
    }
    bd.splice(indicefilmes, 1)
    escreverBd(bd)
    res.status(200).json({resposta: "filme removida com sucesso!"})
}))

// Rota inexistente.
app.use((req, res) => {
    res.status(404).json({erro: "Rota não encontrada"})
})

// Middleware central de erros: registra o erro completo no servidor e responde
// ao cliente sem expor detalhes internos.
app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error)
    }
    const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 500
    console.error(`Erro em ${req.method} ${req.originalUrl}:`, error)
    let mensagem = status < 500 ? error.message : "Erro interno no servidor"
    if (error.type === 'entity.parse.failed') {
        mensagem = "JSON inválido no corpo da requisição"
    }
    res.status(status).json({erro: mensagem})
})

// Execução da API:
const server = app.listen(port, ()=>{
    console.log("API rodando na porta " + port)
})
server.on('error', (error) => {
    console.error("Não foi possível iniciar a API:", error)
    process.exitCode = 1
})

process.on('unhandledRejection', (motivo) => {
    console.error("Promise rejeitada sem tratamento:", motivo)
})
process.on('uncaughtException', (error) => {
    console.error("Exceção não tratada, encerrando a API:", error)
    process.exit(1)
})
