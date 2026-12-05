const express = require('express')
const escapeHtml = require('escape-html')
const { greet } = require('./greet')

const app = express()

app.get('/', (req, res) => {
  res.send(greet())
})

app.get('/hello/:name', (req, res) => {
  res.type('text/plain').send(escapeHtml(greet(req.params.name)))
})

app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.get('/calc', (req, res) => {
  res.send(String(eval(req.query.expr)))
})

module.exports = app
