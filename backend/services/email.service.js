import { BrevoClient } from "@getbrevo/brevo";

export async function sendVerificationEmail(email, verificationUrl) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;

  // Check environment variables
  if (!apiKey) {
    throw new Error("BREVO_API_KEY is missing.");
  }

  if (!senderEmail) {
    throw new Error("BREVO_SENDER_EMAIL is missing.");
  }

  // Initialize Brevo client when needed
  const brevo = new BrevoClient({
    apiKey: apiKey,
  });

  const currentYear = new Date().getFullYear();

  try {
    await brevo.transactionalEmails.sendTransacEmail({
      sender: {
        name: "Pro Connect",
        email: senderEmail,
      },
      to: [{ email }],
      subject: "Verify Your Email | Pro Connect",
      htmlContent: `
        <!DOCTYPE html>
        <html>
          <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
            <div style="max-width: 600px; margin: 30px auto; padding: 25px; border: 1px solid #eee; border-radius: 10px;">
              <h2 style="color: #0a66c2;">Welcome to Pro Connect!</h2>

              <p>Thank you for creating your account.</p>

              <p>Please verify your email address by clicking the button below:</p>

              <a
                href="${verificationUrl}"
                style="display: inline-block; padding: 12px 24px; background: #0a66c2; color: white; text-decoration: none; border-radius: 6px;"
              >
                Verify Email
              </a>

              <p>This verification link is valid for 24 hours.</p>

              <p>If you did not create this account, you can ignore this email.</p>

              <hr />

              <p style="font-size: 12px; color: #777;">
                &copy; ${currentYear} Pro Connect
              </p>
            </div>
          </body>
        </html>
      `,
    });

    return true;
  } catch (error) {
    console.error(
      "Verification email sending failed:",
      error.message,
      error.response?.body || "",
    );

    throw new Error("Unable to send verification email.");
  }
}
