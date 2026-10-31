const express = require('express')
const Router = express.Router()
const { signup, emailVerification, resendVerificationLink, login,forgetPassword, resetPassword, subscribe, unsubscribe, uploadProfilePic, uploadProfileCoverPic, watchLater, updateUserDetails, getChannelDetails } = require('../controllers/userController')

Router.post('/signup', signup)
Router.put('/verify-email', emailVerification)
Router.put('/resend-verification', resendVerificationLink)
Router.post('/login', login)
Router.put('/forget-password',forgetPassword)
Router.put('/reset-password/:verificationToken',resetPassword)
Router.put('/subscribe/:channelId', subscribe)
Router.put('/unsubscribe/:channelId', unsubscribe)
Router.put('/uploadProfilePic', uploadProfilePic)
Router.put('/uploadCoverPic', uploadProfileCoverPic)
Router.put('/watchLater/:videoId', watchLater)
Router.put('/updateProfile', updateUserDetails)
Router.get('/channelDetails/:channelId', getChannelDetails)

module.exports = Router