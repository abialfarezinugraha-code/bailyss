const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys")

const pino = require("pino")
const chalk = require("chalk")
const readline = require("readline")

// INPUT NOMOR
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
})

console.clear()
console.log(chalk.cyan(`
╔══════════════════════════════╗
║        LUXX BOT START        ║
╚══════════════════════════════╝
`))

rl.question("📱 Masukkan nomor (contoh 628xxx): ", async (phone) => {

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("./session/" + phone)

  const sock = makeWASocket({
    logger: pino({ level: "silent" }),
    auth: state
  })

  // 🔑 PAIRING CODE
  if (!sock.authState.creds.registered) {
    const code = await sock.requestPairingCode(phone)
    console.log(chalk.yellow("\n🔗 Pairing Code:"), chalk.white(code))
  }

  sock.ev.on("creds.update", saveCreds)

  sock.ev.on("connection.update", (update) => {
    const { connection, lastDisconnect } = update

    if (connection === "close") {
      const reason = lastDisconnect?.error?.output?.statusCode

      if (reason !== DisconnectReason.loggedOut) {
        startBot()
      } else {
        console.log(chalk.red("❌ Logout"))
      }
    }

    if (connection === "open") {
      console.log(chalk.green(`
✅ BOT CONNECTED (${phone})
`))
    }
  })

  // 📩 CHAT
  sock.ev.on("messages.upsert", async (m) => {
    const msg = m.messages[0]
    if (!msg.message) return

    const text = msg.message.conversation || msg.message.extendedTextMessage?.text
    const from = msg.key.remoteJid

    if (text === ".ping") {
      await sock.sendMessage(from, { text: "pong 🏓" })
    }
  })
}

startBot()

})
