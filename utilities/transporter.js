const nodemailer = require('nodemailer')

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.TRASNPORTER_EMAIL,
        pass: process.env.TRANSPORTER_PASSWORD
    }
})

module.exports = transporter