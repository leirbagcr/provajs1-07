/* 
Instale as bibliotecas e o cliente de API:
npm init
npm i express
Procure pela extensão RapidAPI Client no VSCode.
*/
// Para executar a API no terminal: node index.js
// Link para testar a API: http://localhost:3000/rota
// As rotas de escrita (POST/DELETE) exigem o cabeçalho "x-api-key" com o valor
// da variável de ambiente API_KEY. Ex.: API_KEY=minha-chave node index.js
const express = require("express")
const path = require("path")
const crypto = require("crypto")
const app = express()
const port = 3000
app.use(express.json({ limit: "100kb" })) // configura API para usar JSON.
const fs = require('fs') // importa leitura e escrita de arquivos.

const BD_PATH = path.join(__dirname, 'filmes.json')
const API_KEY = process.env.API_KEY

if (!API_KEY) {
    console.warn("Aviso: API_KEY não definida. As rotas de escrita ficarão indisponíveis.")
}

function lerBd() {
    return JSON.parse(fs.readFileSync(BD_PATH, 'utf8'))
}

function erroInterno(res, error) {
    console.error(error)
    res.status(500).json({ erro: "Erro interno do servidor" })
}

function autenticar(req, res, next) {
    if (!API_KEY) {
        return res.status(503).json({ erro: "Autenticação não configurada no servidor" })
    }
    const chave = req.get("x-api-key") || ""
    const chaveBuffer = Buffer.from(chave)
    const esperadaBuffer = Buffer.from(API_KEY)
    const valida = chaveBuffer.length === esperadaBuffer.length &&
        crypto.timingSafeEqual(chaveBuffer, esperadaBuffer)
    if (!valida) {
        return res.status(401).json({ erro: "Não autorizado" })
    }
    next()
}

function validarFilme(corpo) {
    if (typeof corpo !== "object" || corpo === null || Array.isArray(corpo)) {
        return { valido: false, erro: "Corpo da requisição deve ser um objeto JSON" }
    }
    const { id, titulo, genero } = corpo
    if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
        return { valido: false, erro: "Campo 'id' deve ser um número inteiro positivo" }
    }
    if (typeof titulo !== "string" || titulo.trim().length === 0 || titulo.length > 200) {
        return { valido: false, erro: "Campo 'titulo' deve ser um texto de 1 a 200 caracteres" }
    }
    if (typeof genero !== "string" || genero.trim().length === 0 || genero.length > 100) {
        return { valido: false, erro: "Campo 'genero' deve ser um texto de 1 a 100 caracteres" }
    }
    return { valido: true, filme: { id, titulo: titulo.trim(), genero: genero.trim() } }
}

app.get("/filmes", (req, res) => {
    try{
        const bd = lerBd()
        res.status(200).json({resposta: bd})
    } catch(error){
        erroInterno(res, error)
    }
})
app.get("/filmes/:id", (req,res) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id)) {
        return res.status(400).json({erro: "id inválido"})
    }
    try{
    const bd = lerBd()
    const filme_encontrado = bd.find((filmes) => Number(filmes.id) === id)
    if(!filme_encontrado){
        return res.status(404).json({erro: "filme não encontrado no bd"})
        }
        res.status(200).json({resposta: filme_encontrado})
    } catch(error){
        erroInterno(res, error)
    }
})
app.post("/filmes", autenticar, (req, res) => {
    const validacao = validarFilme(req.body)
    if (!validacao.valido) {
        return res.status(400).json({erro: validacao.erro})
    }
    try{
        const bd = lerBd()
        if (bd.some((filmes) => Number(filmes.id) === validacao.filme.id)) {
            return res.status(409).json({erro: "Já existe um filme com esse id"})
        }
        bd.push(validacao.filme)
        fs.writeFileSync(BD_PATH, JSON.stringify(bd))
        res.status(201).json({resposta: "filme cadastrada com sucesso!!"})
    } catch(error) {
        erroInterno(res, error)
    }
})
app.delete("/filmes/:id", autenticar, (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id)) {
        return res.status(400).json({erro: "id inválido"})
    }
    try{
        const bd = lerBd()
        const indicefilmes = bd.findIndex((filmes) => Number(filmes.id) === id)
        if (indicefilmes == -1){
            return  res.status(404).json({erro: "Erro ao excluir, filme não exites"})
        }
        bd.splice(indicefilmes, 1)
        fs.writeFileSync(BD_PATH, JSON.stringify(bd))
        res.status(200).json({resposta: "filme removida com sucesso!"})
    }catch (error){
        erroInterno(res, error)
    }

})
app.get("/filmes/genero/:genero",(req,res) =>{
    const genero = req.params.genero
    if (typeof genero !== "string" || genero.length > 100) {
        return res.status(400).json({erro: "genero inválido"})
    }
    try{
        const bd = lerBd()
        const filmes = bd.filter((filmes) => filmes.genero === genero)
        if(filmes.length == 0 ){
            return res.status(404).json({erro: "Genero de filme não encontrado"})
        }
        res.status(200).json({resposta: filmes})
    } catch (error) {
        erroInterno(res, error)
    }
})
// Execução da API:
app.listen(port, ()=>{
    console.log("API rodando na porta " + port)
})
