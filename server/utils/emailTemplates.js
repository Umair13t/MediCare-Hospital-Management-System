
const buildAuthEmail = ({
  title,
  preheader,
  heading,
  message,
  buttonText,
  actionUrl,
  expiryText,
  footerText = "If you did not request this, you can safely ignore this email.",
}) => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    ${preheader}
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"
    style="background:#f1f5f9;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0"
          style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;">

          <tr>
            <td align="center" style="background:#0f766e;padding:30px 20px;">
              <div style="font-size:30px;line-height:38px;font-weight:800;color:#ffffff;">
                MediCare<span style="color:#99f6e4;">+</span>
              </div>
              <div style="font-size:12px;letter-spacing:2px;color:#ccfbf1;margin-top:7px;">
                YOUR HEALTH, OUR PRIORITY
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:36px 30px 24px;">
              <div style="font-size:12px;font-weight:bold;letter-spacing:1.5px;color:#0f766e;text-transform:uppercase;">
                MEDICARE ACCOUNT SECURITY
              </div>

              <h1 style="font-size:26px;line-height:34px;color:#0f172a;margin:14px 0 16px;">
                ${heading}
              </h1>

              <p style="font-size:15px;line-height:25px;color:#475569;margin:0 0 25px;">
                ${message}
              </p>

              <table role="presentation" cellspacing="0" cellpadding="0" width="100%">
                <tr>
                  <td align="center" style="padding:4px 0 22px;">
                    <a href="${actionUrl}"
                      style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;padding:15px 28px;border-radius:9px;">
                      ${buttonText}
                    </a>
                  </td>
                </tr>
              </table>

              <div style="background:#f0fdfa;border:1px solid #ccfbf1;border-radius:10px;padding:15px 16px;">
                <p style="font-size:13px;line-height:21px;color:#115e59;margin:0;">
                  <strong>Important:</strong> ${expiryText}
                </p>
              </div>

              <p style="font-size:13px;line-height:21px;color:#64748b;margin:24px 0 8px;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>

              <p style="font-size:12px;line-height:20px;word-break:break-all;margin:0;">
                <a href="${actionUrl}" style="color:#0f766e;">${actionUrl}</a>
              </p>

              <p style="font-size:13px;line-height:21px;color:#64748b;margin:24px 0 0;">
                ${footerText}
              </p>
            </td>
          </tr>

          <tr>
            <td align="center" style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:22px 20px;">
              <p style="font-size:13px;font-weight:bold;color:#334155;margin:0 0 7px;">
                MediCare Hospital Management
              </p>
              <p style="font-size:11px;line-height:18px;color:#94a3b8;margin:0;">
                This is an automated security email. Please do not reply to this message.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

module.exports = { buildAuthEmail };
