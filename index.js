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

app.get("/filmes", (req, res) => {
    try{
        const bd = JSON.parse(fs.readFileSync('filmes.json','utf8'))
        res.status(200).json({resposta: bd})
    } catch(error){
        res.status(500).json({resposta: error.message})
    }
})
app.get("/filmes/:id", (req,res) => {
    const id = req.params.id
    try{
    const bd = JSON.parse(fs.readFileSync('filmes.json','utf8'))
    const filme_encontrado = bd.find((filmes) => filmes.id == id)
    if(!filme_encontrado){
        return res.status(404).json({erro: "filme não encontrado no bd"})
        }
        res.status(200).json({resposta: filme_encontrado})
    } catch(error){
        res.status(500).json({resposta: error.message})
    }
})
app.post("/filmes", (req, res) => {
    const filmes = req.body
    try{
        const bd = JSON.parse(fs.readFileSync('filmes.json', 'utf8'))
        bd.push(filmes)
        fs.writeFileSync('filmes.json', JSON.stringify(bd))
        res.status(201).json({resposta: "filme cadastrada com sucesso!!"})
    } catch(error) {
        res.status(500).json({resposta: error.message})
    }
})
app.delete("/filmes/:id", (req, res) => {
    const id = req.params.id
    try{
        const bd = JSON.parse(fs.readFileSync('filmes.json','utf8'))
        const indicefilmes = bd.findIndex((filmes) => filmes.id == id)
        if (indicefilmes == -1){
            return  res.status(404).json({erro: "Erro ao excluir, filme não exites"})
        }
        bd.splice(indicefilmes, 1)
        fs.writeFileSync('filmes.json', JSON.stringify(bd))
        res.status(200).json({resposta: "filme removida com sucesso!"})
    }catch (error){
        res.status(500).json({erro: error.message})
    }

})
app.get("/filmes/genero/:genero",(req,res) =>{
    const genero = req.params.genero
    try{
        const bd = JSON.parse(fs.readFileSync('filmes.json', 'utf8'))
        const filmes = bd.filter((filmes) => filmes.genero == genero)
        if(filmes.length == 0 ){
            return res.status(404).json({erro: "Genero de filme não encontrado"})
        }
        res.status(200).json({resposta: filmes})
    } catch (error) {
        res.status(500).json({reposta: error.message})
    }
})
// Execução da API:
if (require.main === module) {
    app.listen(port, ()=>{
        console.log("API rodando na porta " + port)
    })
}

module.exports = app
