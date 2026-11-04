const buildOtpEmail = ({
  title,
  heading,
  message,
  otp,
  expiryText,
}) => `
<!DOCTYPE html>
<html>
  <body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;padding:32px 12px">
    <div style="max-width:520px;margin:auto;background:#ffffff;border-radius:12px;padding:32px">
      <h2 style="color:#0f766e;margin-top:0">MediCare</h2>
      <p style="color:#64748b;font-size:12px">${title}</p>
      <h2 style="color:#0f172a">${heading}</h2>
      <p style="color:#475569;line-height:1.6">${message}</p>
      <div style="margin:28px 0;padding:18px;background:#f0fdfa;border-radius:10px;text-align:center">
        <div style="font-size:32px;font-weight:700;letter-spacing:8px;color:#0f766e">
          ${otp}
        </div>
      </div>
      <p style="color:#64748b">${expiryText}</p>
      <p style="color:#64748b;font-size:12px">
        If you did not request this code, you can ignore this email.
      </p>
    </div>
  </body>
</html>
`;

module.exports = { buildOtpEmail };