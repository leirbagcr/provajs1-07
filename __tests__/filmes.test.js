const fs = require('fs')
const request = require('supertest')
const app = require('../index')

const filmes = [
    { id: 1, titulo: "Matrix", genero: "acao" },
    { id: 2, titulo: "Toy Story", genero: "animacao" },
    { id: 3, titulo: "Duro de Matar", genero: "acao" }
]

let bd

beforeEach(() => {
    bd = JSON.parse(JSON.stringify(filmes))
    jest.spyOn(fs, 'readFileSync').mockImplementation(() => JSON.stringify(bd))
    jest.spyOn(fs, 'writeFileSync').mockImplementation(() => {})
})

afterEach(() => {
    jest.restoreAllMocks()
})

describe("GET /filmes", () => {
    it("retorna todos os filmes", async () => {
        const res = await request(app).get("/filmes")
        expect(res.status).toBe(200)
        expect(res.body).toEqual({ resposta: filmes })
    })

    it("retorna 500 quando a leitura do bd falha", async () => {
        fs.readFileSync.mockImplementation(() => { throw new Error("falha de leitura") })
        const res = await request(app).get("/filmes")
        expect(res.status).toBe(500)
        expect(res.body).toEqual({ resposta: "falha de leitura" })
    })
})

describe("GET /filmes/:id", () => {
    it("retorna o filme correspondente ao id", async () => {
        const res = await request(app).get("/filmes/2")
        expect(res.status).toBe(200)
        expect(res.body).toEqual({ resposta: filmes[1] })
    })

    it("retorna 404 quando o id não existe", async () => {
        const res = await request(app).get("/filmes/99")
        expect(res.status).toBe(404)
        expect(res.body).toEqual({ erro: "filme não encontrado no bd" })
    })

    it("retorna 500 quando o bd está inválido", async () => {
        fs.readFileSync.mockImplementation(() => "não é json")
        const res = await request(app).get("/filmes/1")
        expect(res.status).toBe(500)
        expect(res.body.resposta).toBeDefined()
    })
})

describe("POST /filmes", () => {
    it("cadastra um novo filme no bd", async () => {
        const novo = { id: 4, titulo: "Up", genero: "animacao" }
        const res = await request(app).post("/filmes").send(novo)
        expect(res.status).toBe(201)
        expect(res.body).toEqual({ resposta: "filme cadastrada com sucesso!!" })
        expect(fs.writeFileSync).toHaveBeenCalledWith('filmes.json', JSON.stringify([...filmes, novo]))
    })

    it("retorna 500 quando a escrita falha", async () => {
        fs.writeFileSync.mockImplementation(() => { throw new Error("disco cheio") })
        const res = await request(app).post("/filmes").send({ id: 5 })
        expect(res.status).toBe(500)
        expect(res.body).toEqual({ resposta: "disco cheio" })
    })
})

describe("DELETE /filmes/:id", () => {
    it("remove o filme do bd", async () => {
        const res = await request(app).delete("/filmes/1")
        expect(res.status).toBe(200)
        expect(res.body).toEqual({ resposta: "filme removida com sucesso!" })
        expect(fs.writeFileSync).toHaveBeenCalledWith('filmes.json', JSON.stringify([filmes[1], filmes[2]]))
    })

    it("retorna 404 quando o filme não existe", async () => {
        const res = await request(app).delete("/filmes/99")
        expect(res.status).toBe(404)
        expect(res.body).toEqual({ erro: "Erro ao excluir, filme não exites" })
        expect(fs.writeFileSync).not.toHaveBeenCalled()
    })

    it("retorna 500 quando a escrita falha", async () => {
        fs.writeFileSync.mockImplementation(() => { throw new Error("permissão negada") })
        const res = await request(app).delete("/filmes/1")
        expect(res.status).toBe(500)
        expect(res.body).toEqual({ erro: "permissão negada" })
    })
})

describe("GET /filmes/genero/:genero", () => {
    it("retorna todos os filmes do gênero", async () => {
        const res = await request(app).get("/filmes/genero/acao")
        expect(res.status).toBe(200)
        expect(res.body).toEqual({ resposta: [filmes[0], filmes[2]] })
    })

    it("retorna 404 quando nenhum filme tem o gênero", async () => {
        const res = await request(app).get("/filmes/genero/terror")
        expect(res.status).toBe(404)
        expect(res.body).toEqual({ erro: "Genero de filme não encontrado" })
    })

    it("retorna 500 quando a leitura do bd falha", async () => {
        fs.readFileSync.mockImplementation(() => { throw new Error("bd ausente") })
        const res = await request(app).get("/filmes/genero/acao")
        expect(res.status).toBe(500)
        expect(res.body).toEqual({ reposta: "bd ausente" })
    })
})
