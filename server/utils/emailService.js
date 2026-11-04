
const sendEmail = async ({ to, subject, html }) => {
  const apiKey = process.env.BREVO_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    throw new Error("Email service configuration is missing");
  }

  if (!to || !subject || !html) {
    throw new Error("Email recipient, subject and HTML are required");
  }

  // Extract sender name and email from:
  // MediCare <akbar54014@gmail.com>
  const senderMatch = from.match(/^(.*?)\s*<([^<>]+)>$/);

  const sender = senderMatch
    ? {
        name: senderMatch[1].trim(),
        email: senderMatch[2].trim(),
      }
    : {
        name: "MediCare",
        email: from.trim(),
      };

  // Support both a single recipient and an array.
  const recipients = (Array.isArray(to) ? to : [to]).map((recipient) => {
    if (typeof recipient === "string") {
      return { email: recipient };
    }

    return recipient;
  });

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "accept": "application/json",
        "api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender,
        to: recipients,
        subject,
        htmlContent: html,
      }),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("Brevo email error:", {
        status: response.status,
        message: result.message || "Email delivery failed",
      });

      throw new Error("Email delivery failed");
    }

    return result;
  } catch (error) {
    if (error.message === "Email delivery failed") {
      throw error;
    }

    console.error("Brevo connection error:", error.message);
    throw new Error("Email service unavailable");
  }
};

module.exports = { sendEmail };
