const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

/**
 * Send a verification email to a newly registered user.
 * @param {string} toEmail - Recipient email address
 * @param {string} token   - Raw verification token
 * @param {string} appUrl  - Base URL of the frontend app (not used directly — backend redirects)
 */
async function sendVerificationEmail(toEmail, token, appUrl) {
    // Link goes to backend which verifies and redirects to frontend
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    const verifyUrl = `${backendUrl}/api/auth/verify-email?token=${token}`;

    const mailOptions = {
        from: `"TT Sales Monitor" <${process.env.EMAIL_USER}>`,
        to: toEmail,
        subject: 'Activez votre compte TT Sales Monitor',
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #f8fafc; padding: 32px; border-radius: 12px;">
            <div style="text-align: center; margin-bottom: 24px;">
                <h1 style="color: #0056A6; font-size: 22px; margin: 0;">TT Sales Monitor</h1>
                <p style="color: #64748b; font-size: 13px; margin: 4px 0 0;">Tunisie Telecom</p>
            </div>
            <div style="background: #ffffff; border-radius: 10px; padding: 28px; border: 1px solid #e2e8f0;">
                <h2 style="color: #1e293b; font-size: 18px; margin: 0 0 12px;">Vérifiez votre adresse email</h2>
                <p style="color: #475569; font-size: 14px; line-height: 1.6; margin: 0 0 24px;">
                    Merci de vous être inscrit. Cliquez sur le bouton ci-dessous pour activer votre compte.
                    Ce lien expire dans <strong>24 heures</strong>.
                </p>
                <div style="text-align: center; margin: 24px 0;">
                    <a href="${verifyUrl}"
                       style="background: #0056A6; color: #ffffff; text-decoration: none; padding: 12px 32px; border-radius: 8px; font-size: 14px; font-weight: 600; display: inline-block;">
                        Activer mon compte
                    </a>
                </div>
                <p style="color: #94a3b8; font-size: 12px; margin: 20px 0 0; border-top: 1px solid #f1f5f9; padding-top: 16px;">
                    Si vous n'avez pas créé de compte, ignorez cet email.<br>
                    Lien direct : <a href="${verifyUrl}" style="color: #0056A6;">${verifyUrl}</a>
                </p>
            </div>
        </div>
        `,
    };

    await transporter.sendMail(mailOptions);
}

module.exports = { sendVerificationEmail };
