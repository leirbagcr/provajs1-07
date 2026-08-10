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
const { lerBd, salvarBd, rota } = require('./db') // acesso ao bd de filmes.

app.get("/filmes", rota((req, res) => {
    res.status(200).json({resposta: lerBd()})
}))
app.get("/filmes/:id", rota((req, res) => {
    const id = req.params.id
    const filme_encontrado = lerBd().find((filmes) => filmes.id == id)
    if(!filme_encontrado){
        return res.status(404).json({erro: "filme não encontrado no bd"})
    }
    res.status(200).json({resposta: filme_encontrado})
}))
app.post("/filmes", rota((req, res) => {
    const bd = lerBd()
    bd.push(req.body)
    salvarBd(bd)
    res.status(201).json({resposta: "filme cadastrada com sucesso!!"})
}))
app.delete("/filmes/:id", rota((req, res) => {
    const id = req.params.id
    const bd = lerBd()
    const indicefilmes = bd.findIndex((filmes) => filmes.id == id)
    if (indicefilmes == -1){
        return  res.status(404).json({erro: "Erro ao excluir, filme não exites"})
    }
    bd.splice(indicefilmes, 1)
    salvarBd(bd)
    res.status(200).json({resposta: "filme removida com sucesso!"})
}))
app.get("/filmes/genero/:genero", rota((req, res) => {
    const genero = req.params.genero
    const filmes = lerBd().filter((filmes) => filmes.genero == genero)
    if(filmes.length == 0 ){
        return res.status(404).json({erro: "Genero de filme não encontrado"})
    }
    res.status(200).json({resposta: filmes})
}))
// Execução da API:
app.listen(port, ()=>{
    console.log("API rodando na porta " + port)
})
