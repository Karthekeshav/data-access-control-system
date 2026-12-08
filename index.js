const express = require('express')

const app = express()

app.use(express.json())

app.get('/', (req, res) => {
    console.log("server should be start")
})

const PORT  = process