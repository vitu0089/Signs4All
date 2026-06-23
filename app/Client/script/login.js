const passwordField = document.getElementById("password")
const button = document.getElementById("passwordButton")

async function SendPassword() {
    let password = passwordField.value
    let encryptedPassword = Array.from(new Uint8Array(
        await crypto.subtle.digest("SHA-256",
            new TextEncoder().encode(password)
        )
    )).map(b => b.toString(16).padStart(2, "0")).join("")

    let request = new XMLHttpRequest()
    request.open("POST", "/login/submit", true)
    request.setRequestHeader("Content-Type", "text/plain")
    request.onload = () => {
        if (request.status == 403) {
            // Password failed
            passwordField.value = ""
            passwordField.style.backgroundColor = "#d90f0f"
            setTimeout(() => {
                passwordField.style.backgroundColor = ""
            }, 400)
        } else if (request.status == 200) {
            window.location.href = "/home"
        }
    }

    request.send(encryptedPassword)
}

button.onclick = SendPassword
passwordField.addEventListener("keydown", (event) => {
    if (event.key == "Enter") {
        SendPassword()
    }
})