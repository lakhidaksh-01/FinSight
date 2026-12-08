const emailConfigured = Boolean(
  process.env.BREVO_API_KEY && process.env.SMTP_FROM
);

export const sendPasswordResetOtp = async (email, otp) => {
  if (!emailConfigured) {
    throw new Error("Password reset email delivery is not configured");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
      accept: "application/json"
    },
    body: JSON.stringify({
      sender: { name: "FinSight", email: process.env.SMTP_FROM },
      to: [{ email }],
      subject: "FinSight Password Reset OTP",
      textContent: `Your FinSight password reset OTP is ${otp}. It will expire in 90 seconds.`,
      htmlContent: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
        <h2>FinSight Password Reset</h2>

        <p>We received a request to reset your FinSight password.</p>

        <p>Your OTP is:</p>

        <h1 style="letter-spacing: 8px;">${otp}</h1>

        <p>
          This OTP is valid for <strong>90 seconds</strong>.
        </p>

        <p>
          If you did not request a password reset, you can safely ignore
          this email.
        </p>
      </div>
    `
    }),
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    throw new Error(
      `Brevo email failed (${response.status}): ${await response.text()}`
    );
  }
};