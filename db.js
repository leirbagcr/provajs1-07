const fs = require('fs')

const ARQUIVO_BD = 'filmes.json'

function lerBd() {
    return JSON.parse(fs.readFileSync(ARQUIVO_BD, 'utf8'))
}

function salvarBd(bd) {
    fs.writeFileSync(ARQUIVO_BD, JSON.stringify(bd))
}

// Executa o handler tratando erros de leitura/escrita do bd.
function rota(handler) {
    return (req, res) => {
        try {
            handler(req, res)
        } catch (error) {
            res.status(500).json({ erro: error.message })
        }
    }
}

module.exports = { lerBd, salvarBd, rota }
