const User = require('../model/User')
const jwt = require('jsonwebtoken')
const Video = require('../model/Video')
const bcrypt = require('bcrypt')
const cloudinary = require('../configure/cloudinary')
const transporter = require('../utilities/transporter')
const crypto = require('crypto')
const nodemailer = require('nodemailer')


const signup = async (req, res) => {
    try {

        const user = await User.findOne({ email: req.body.email });

        if (user) {
            if (user.isVerified) {
                return res.status(401).json({
                    msg: "Email already registered"
                });
            }
            else {
                const deletedUser = await User.findByIdAndDelete(user._id);
                // console.log(deletedUser);
                // console.log('User Deleted')
            }
        }

        // if (isEmailExist.length > 0) {
        //     return res.status(400).json({
        //         msg: 'email already registered'
        //     })
        // }

        // const isChannelExist = await User.find({ channelName: req.body.channelName })
        // if (isChannelExist.length > 0) {
        //     return res.status(400).json({
        //         msg: 'channel name already exist try different one'
        //     })
        // }

        const hash = await bcrypt.hash(req.body.password, 10)
        const verificationToken = crypto.randomBytes(32).toString("hex");
        const verificationTokenExpire = new Date(Date.now() + 1000 * 60 * 15)
        const newUser = new User({
            channelName: req.body.channelName,
            email: req.body.email,
            password: hash,
            description: req.body.description,
            verificationToken: verificationToken,
            verificationTokenExpire: verificationTokenExpire
        })

        // console.log('User Created')
        console.log(newUser)

        const result = await newUser.save()

        await transporter.sendMail({
            from: process.env.TRASNPORTER_EMAIL,
            to: req.body.email,
            subject: "Verify your Email",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 30px; text-align: center; background-color: #f8fafc; border-radius: 12px;">

                <h2 style="color: #0f172a;">Verify Your Email Address</h2>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                Thank you for signing up! Please verify your email address
                by clicking the button below.
                </p>
                
                <a href="http://localhost:5173/user/verify-email/${newUser.verificationToken}"
                style="display: inline-block; margin: 20px 0; padding: 14px 28px; background-color: #2563eb; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold;">
                Verify Email
                </a>
                
                <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
                If you didn't create an account, you can safely ignore this email.
                </p>
                
                <p style="color: #94a3b8; font-size: 12px;">
                This is an automated email. Please do not reply.
                </p>
                
            </div>`
        })

        res.status(200).json({
            msg: 'Account created',
            newUser: {
                _id: result._id,
                channelName: result.channelName
            }
        })
    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error: err.message
        })
    }
}

const emailVerification = async (req, res) => {
    try {
        console.log(req.query.email)
        console.log(req.query.verificationToken)

        const user = await User.findOne({
            email: req.query.email,
            verificationToken: req.query.verificationToken,
            verificationTokenExpire: {
                $gt: Date.now()
            }
        })

        if (!user) {
            return res.status(400).json({
                msg: "invalid token or token Expired"
            })
        }

        user.isVerified = true
        user.verificationToken = undefined
        user.verificationTokenExpire = undefined
        await user.save()

        console.log(user)

        res.status(200).json({
            msg: "email verified successfully"
        })
    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error: err
        })
    }
}


const resendVerificationLink = async (req, res) => {
    try {
        const user = await User.findOne({ email: req.body.email })

        // console.log(user)

        if (!user) {
            return res.status(401).json({
                msg: 'invalid email'
            })
        }

        if (user.isVerified) {
            return res.status(404).json({
                msg: 'user is already verified'
            })
        }

        const verificationToken = crypto.randomBytes(32).toString("hex");
        const verificationTokenExpire = new Date(Date.now() + 1000 * 60 * 15)
        user.verificationToken = verificationToken
        user.verificationTokenExpire = verificationTokenExpire

        await user.save()

        await transporter.sendMail({
            from: process.env.TRASNPORTER_EMAIL,
            to: req.body.email,
            subject: "Verify your Email",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 30px; text-align: center; background-color: #f8fafc; border-radius: 12px;">

                <h2 style="color: #0f172a;">Verify Your Email Address</h2>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                Thank you for signing up! Please verify your email address
                by clicking the button below.
                </p>
                
                <a href="http://localhost:5173/user/verify-email/${user.verificationToken}"
                style="display: inline-block; margin: 20px 0; padding: 14px 28px; background-color: #2563eb; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold;">
                Verify Email
                </a>
                
                <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
                If you didn't create an account, you can safely ignore this email.
                </p>
                
                <p style="color: #94a3b8; font-size: 12px;">
                This is an automated email. Please do not reply.
                </p>
                
            </div>`
        })

        console.log(verificationToken)

        res.status(200).json({
            msg: 'verification mail sent'
        })

    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error: err
        })
    }
}


const login = async (req, res) => {
    try {
        const checkEmail = await User.findOne({ email: req.body.email })
        if (!checkEmail) {
            return res.status(400).json({
                msg: 'email not registered do signup first'
            })
        }

        const verifyPass = await bcrypt.compare(req.body.password, checkEmail.password)
        if (!verifyPass) {
            return res.status(401).json({
                msg: "email and password doesn't match"
            })
        }

        if (!checkEmail.isVerified) {
            return res.status(404).json({
                error: 'email is not verified'
            })
        }

        const token = jwt.sign(
            {
                _id: checkEmail._id,
                email: checkEmail.email,
                channelName: checkEmail.channelName
            },
            process.env.SEC_KEY,
            {
                expiresIn: '30d'
            })

        res.status(200).json({
            channelName: checkEmail.channelName,
            channelId: checkEmail._id,
            token: token
        })
    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error: err.message
        })
    }
}

const forgetPassword = async (req, res) => {
    try {
        const user = await User.findOne({ email: req.body.email })

        if (!user) {
            return res.status(400).json({
                msg: 'User not found'
            })
        }

        const verificationToken = crypto.randomBytes(32).toString("hex");
        const verificationTokenExpire = new Date(Date.now() + 1000 * 60 * 15)
        user.verificationToken = verificationToken
        user.verificationTokenExpire = verificationTokenExpire

        await user.save()

        await transporter.sendMail({
            from: process.env.TRASNPORTER_EMAIL,
            to: req.body.email,
            subject: "Verify your Email",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 30px; text-align: center; background-color: #f8fafc; border-radius: 12px;">

                <h2 style="color: #0f172a;">Verify Your Email Address</h2>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                We recieved request for password updation! Please verify your email address
                by clicking the button below.
                </p>
                
                <a href="http://localhost:5173/user/reset-password/${user.verificationToken}"
                style="display: inline-block; margin: 20px 0; padding: 14px 28px; background-color: #2563eb; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold;">
                Verify Email
                </a>
                
                <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
                If you didn't made the request, you can safely ignore this email.
                </p>
                
                <p style="color: #94a3b8; font-size: 12px;">
                This is an automated email. Please do not reply.
                </p>
                
            </div>`
        })

        console.log(verificationToken)

        res.status(200).json({
            msg: 'Reset password link sent'
        })

    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error : err
        })
    }
}

const resetPassword = async (req, res) => {
    try {
        const user = await User.findOne({
            // email: req.query.email,
            verificationToken: req.params.verificationToken,
            verificationTokenExpire: {
                $gt: Date.now()
            }
        })

        if (!user) {
            return res.status(400).json({
                msg: "invalid token or token Expired"
            })
        }

        if (!user.isVerified) {
            return res.status({
                msg: 'User is not verified'
            })
        }

        user.password = await bcrypt.hash(req.body.password, 10)
        user.verificationToken = undefined
        user.verificationTokenExpire = undefined

        await user.save()

        res.status(200).json({
            msg: "Password changed successfully"
        })

    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error: err
        })
    }
}

const subscribe = async (req, res) => {
    try {
        const channelId = req.params.channelId
        const token = req.headers.authorization.split(' ')[1]
        const tokenData = jwt.verify(token, process.env.SEC_KEY)

        console.log(tokenData)

        if (channelId == tokenData._id) {
            return res.status(401).json({
                msg: 'You cant subscribe yourself'
            })
        }

        const channel = await User.findById(channelId)
        if (!channel) {
            return res.status(404).json({
                msg: 'channel not found'
            })
        }

        if (channel.subscribers.includes(tokenData._id)) {
            return res.status(401).json({
                msg: 'you already subscribed'
            })
        }

        channel.subscribers.push(tokenData._id)
        channel.subscriberCount += 1
        await channel.save()

        // console.log(channelId)
        // console.log(channel._id)

        console.log(tokenData._id)
        const user = await User.findById(tokenData._id)
        console.log(user)
        user.subscribedTo.push(channelId)
        await user.save()

        res.status(200).json({
            msg: 'Subscribed',
            subscriberCount: channel.subscriberCount,
            subscribeStatus: true
        })

    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error: err.message
        })
    }
}

const unsubscribe = async (req, res) => {
    try {
        const channelId = req.params.channelId
        const token = req.headers.authorization.split(' ')[1]
        const tokenData = jwt.verify(token, process.env.SEC_KEY)

        const channel = await User.findById(channelId)
        if (!channel) {
            res.status(400).json({
                msg: 'channel not found'
            })
        }

        if (!channel.subscribers.includes(tokenData._id)) {
            return res.status(400).json({
                msg: 'You havent subscribed '
            })
        }

        const subscribers = channel.subscribers.filter(userId => userId != tokenData._id)
        channel.subscribers = subscribers

        channel.subscriberCount -= 1
        await channel.save()

        const user = await User.findById(tokenData._id)
        const subscribedTo = user.subscribedTo.filter(channelID => channelID != channelId)
        user.subscribedTo = subscribedTo
        await user.save()

        res.status(200).json({
            msg: 'Unsubscribed',
            subscriberCount: channel.subscriberCount,
            subscribeStatus: false
        })
    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error: err.message
        })
    }
}

const uploadProfilePic = async (req, res) => {
    try {
        const token = req.headers.authorization.split(' ')[1]
        const tokenData = jwt.verify(token, process.env.SEC_KEY)

        console.log('file upload call hua')
        const user = await User.findById(tokenData._id)
        if (!user) {
            return res.status(401).json({
                msg: 'user not found'
            })
        }

        if (!req.files && !req.files.profilePic) {
            return res.status(400).json({
                msg: 'File Not Found'
            })
        }
        console.log('file mil gya')
        if (user.profilePicUrl) {
            await cloudinary.uploader.destroy(user.profilePicId)
            console.log('file delete krdiya')
        }

        const result = await cloudinary.uploader.upload(req.files.profilePic.tempFilePath)

        user.profilePicUrl = result.secure_url
        user.profilePicId = result.public_id

        console.log('file upload ho gya')
        await user.save()
        res.status(200).json({
            msg: 'profile Pic uploaded'
        })
    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error: err.message
        })
    }
}

const uploadProfileCoverPic = async (req, res) => {
    try {
        const token = req.headers.authorization.split(' ')[1]
        const tokenData = jwt.verify(token, process.env.SEC_KEY)

        // console.log('file upload call hua')
        const user = await User.findById(tokenData._id)
        if (!user) {
            return res.status(401).json({
                msg: 'user not found'
            })
        }

        if (!req.files && !req.files.coverPic) {
            return res.status(400).json({
                msg: 'File Not Found'
            })
        }
        // console.log('file mil gya')
        if (user.coverPicUrl) {
            await cloudinary.uploader.destroy(user.coverPicId)
            // console.log('file delete krdiya')
        }

        const result = await cloudinary.uploader.upload(req.files.coverPic.tempFilePath)

        user.coverPicUrl = result.secure_url
        user.coverPicId = result.public_id

        // console.log('file upload ho gya')
        await user.save()
        res.status(200).json({
            msg: 'profile CoverPic uploaded'
        })
    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error: err.message
        })
    }
}

const updateUserDetails = async (req, res) => {
    try {
        const token = req.headers.authorization.split(' ')[1]
        const tokenData = jwt.verify(token, process.env.SEC_KEY)
        const userId = tokenData._id

        const channelData = await User.findById(userId)
        if (!channelData) {
            return res.status(400).json({
                msg: 'Channel Not Found'
            })
        }

        if (!req.body.channelName || !req.body.password || !req.body.description) {
            return res.status(401).json({
                msg: 'These field is required'
            })
        }

        const verifyPass = await bcrypt.compare(req.body.password, channelData.password)
        if (!verifyPass) {
            return res.status(401).json({
                msg: "email and password doesn't match"
            })
        }

        if (req.body.newPassword) {
            channelData.password = await bcrypt.hash(req.body.newPassword, 10)
        }

        channelData.channelName = req.body.channelName
        // channelData.email = channelData.email
        channelData.password = channelData.password
        channelData.description = req.body.description

        await channelData.save()
        res.status(200).json({
            msg: 'changes done'
        })
    }
    catch (err) {
        console.log(err)
    }
}

const watchLater = async (req, res) => {
    try {
        const videoId = req.params.videoId
        const token = req.headers.authorization.split(' ')[1]
        const tokenData = jwt.verify(token, process.env.SEC_KEY)

        const video = await Video.findById(videoId)
        if (!video) {
            res.status(400).json({
                msg: 'Video Not Found'
            })
        }

        const channel = await User.findById(tokenData._id)
        channel.watchLater.push(videoId)

        await channel.save()

        res.status(200).json({
            msg: 'Video Added to Watch Later'
        })

    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            error: err
        })
    }
}

const getChannelDetails = async (req, res) => {
    try {
        const channelId = req.params.channelId
        const channelData = await User.findById(channelId).select('_id channelName email description profilePicUrl coverPicUrl subscriberCount')

        res.status(200).json({
            channel: channelData
        })
    }
    catch (err) {

    }
}

module.exports = { signup, emailVerification, resendVerificationLink, forgetPassword, resetPassword, login, subscribe, unsubscribe, uploadProfilePic, uploadProfileCoverPic, watchLater, updateUserDetails, getChannelDetails }