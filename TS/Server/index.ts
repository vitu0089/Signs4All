import express from "express"
import cookieParser from "cookie-parser"
import fs from "fs"

// Variables
const app = express()
const webPort = 80
const tokenLength = 60
const tokenExpireTimeSeconds = 3_600
let signInTokens : {[key:string] : {ExpireTime : number}} = {}
let encryptedPassword : string | null = null

// Genereal functions
function GetTickInSeconds() {
    return Math.floor(new Date().getTime() / 1000)
}

function GetRandomToken() {
    let token = ""

    for (let i = 1; i <= tokenLength; i++) {
        token += Math.floor(Math.random() * 9)
    }

    return token
}

async function HashPassword() {
    const password = process.env.PASSWORD
    if (!password) {
        throw "No password found in enviroment variables"
    }

    const newPassword = Array.from(new Uint8Array(
        await crypto.subtle.digest("SHA-256",
            new TextEncoder().encode(password)
        )
    )).map(b => b.toString(16).padStart(2, "0")).join("")

    encryptedPassword = newPassword
    console.log("New encrypted password is:", newPassword)
}

// Use
app.use(cookieParser())
app.use(express.text())

// Website Connections
app.get("/", (req, res) => {
    res.redirect("/home")
})

app.get("/home", (req, res) => {
    const verificationToken = signInTokens[req.cookies.AccessCookie]
    if (!verificationToken || verificationToken.ExpireTime <= GetTickInSeconds()) {
        res.redirect("/login")
        return
    }

    res.send("Test")
})

app.get("/login", (req, res) => {
    const verificationToken = signInTokens[req.cookies.AccessCookie]
    if (verificationToken && verificationToken.ExpireTime > GetTickInSeconds()) {
        res.redirect("/home")
        return
    }

    res.sendFile(fs.realpathSync("./app/Client/page/login.html"))
})

// Resource Connections
app.get("/css/:name", (req, res) => {
    res.sendFile(
        fs.realpathSync(`./app/Client/css/${req.params.name}`)
    )
})

app.get("/script/:name", (req, res) => {
    res.sendFile(
        fs.realpathSync(`./app/Client/script/${req.params.name}`)
    )
})

// Action Connections
app.post("/login/submit", (req, res) => {
    const verificationToken = signInTokens[req.cookies.AccessCookie]
    if (verificationToken && verificationToken.ExpireTime > GetTickInSeconds()) {
        res.redirect("/home")
        return
    }

    const passwordAttempt = req.body
    if (passwordAttempt == encryptedPassword) {
        // Password correct, generate token
        let token = GetRandomToken()

        signInTokens[token] = {
            ExpireTime : GetTickInSeconds() + tokenExpireTimeSeconds
        }

        // Apply token and redirect
        res.cookie("AccessCookie", token, {maxAge: tokenExpireTimeSeconds * 1000, httpOnly: true})
        res.sendStatus(200)

    } else {
        // Password incorrect, get out
        res.sendStatus(403)
    }
})

// Setup
HashPassword()

// Listen on port
app.listen(webPort, () => {
    console.log(`Listening on port: ${webPort}`)
})