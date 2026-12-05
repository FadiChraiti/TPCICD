const express = require('express')
const { greet } = require('./greet')

const app = express()

app.get('/', (req, res) => {
  res.send(greet())
})

app.get('/hello/:name', (req, res) => {
  const safeName = String(req.params.name).replace(/[<>&"']/g, '')
  res.type('text/plain').send(greet(safeName))
})

app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

module.exports = app
