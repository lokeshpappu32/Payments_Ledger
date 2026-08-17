def _shell(company_name, support_email, body_html):
    return f"""
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#F3F1EA;font-family:Georgia, 'Times New Roman', serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F3F1EA;padding:32px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border:1px solid #E4E1D8;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background-color:#14213D;padding:24px 32px;">
              <span style="color:#F3F1EA;font-size:20px;letter-spacing:0.5px;font-family:Georgia, serif;">{company_name}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;color:#14213D;font-size:15px;line-height:1.6;">
              {body_html}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background-color:#FAFAF8;border-top:1px solid #E4E1D8;color:#6B6656;font-size:12px;font-family:Arial, sans-serif;">
              This is an automated message from {company_name}. If you were not expecting this email, please do not click any links and contact us directly at {support_email}.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
"""


def payment_request_email(company_name_sender, support_email, recipient_company, invoice, pay_url):
    body = f"""
    <p style="margin:0 0 16px;">Dear {recipient_company.contact_person or recipient_company.name} team,</p>
    <p style="margin:0 0 16px;">This is a payment request from <strong>{company_name_sender}</strong> for goods/services supplied as detailed below.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border:1px solid #E4E1D8;border-radius:6px;">
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #E4E1D8;font-family:Arial,sans-serif;font-size:13px;color:#6B6656;">Invoice Number</td>
        <td style="padding:14px 18px;border-bottom:1px solid #E4E1D8;font-family:'Courier New',monospace;font-size:13px;text-align:right;">{invoice.invoice_number}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #E4E1D8;font-family:Arial,sans-serif;font-size:13px;color:#6B6656;">Billing Period</td>
        <td style="padding:14px 18px;border-bottom:1px solid #E4E1D8;font-family:'Courier New',monospace;font-size:13px;text-align:right;">{invoice.month}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #E4E1D8;font-family:Arial,sans-serif;font-size:13px;color:#6B6656;">Goods / Services</td>
        <td style="padding:14px 18px;border-bottom:1px solid #E4E1D8;font-family:Arial,sans-serif;font-size:13px;text-align:right;">{invoice.product_details or '-'}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;font-family:Arial,sans-serif;font-size:14px;color:#14213D;font-weight:bold;">Amount Due</td>
        <td style="padding:14px 18px;font-family:'Courier New',monospace;font-size:18px;text-align:right;color:#1F7A5C;font-weight:bold;">{invoice.currency} {invoice.amount:,.2f}</td>
      </tr>
    </table>

    <p style="margin:0 0 20px;">To complete payment securely, please use the button below. You will be asked to verify a one-time passcode sent separately to this email address before the payment page unlocks.</p>

    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
      <tr>
        <td style="background-color:#1F7A5C;border-radius:6px;">
          <a href="{pay_url}" target="_blank" style="display:inline-block;padding:14px 28px;color:#FFFFFF;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;text-decoration:none;">Pay Securely Now</a>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 8px;font-family:Arial, sans-serif; font-size:12px; color:#6B6656;">If the button doesn't work, copy this link into your browser:</p>
    <p style="margin:0 0 16px;font-family:'Courier New',monospace;font-size:12px;word-break:break-all;color:#6B6656;">{pay_url}</p>

    <p style="margin:24px 0 0;font-family:Arial, sans-serif; font-size:12px; color:#B3412C; background:#FBEEEA; padding:12px 14px; border-radius:6px;">
      Security note: always check that this email came from <strong>{support_email}</strong> and that the payment link's domain matches ours exactly before entering any code or making a payment. We will never ask you to share your one-time passcode with anyone, including our own staff.
    </p>
    """
    return _shell(company_name_sender, support_email, body)


def otp_email(company_name_sender, support_email, recipient_company, otp, expiry_minutes):
    body = f"""
    <p style="margin:0 0 16px;">Dear {recipient_company.contact_person or recipient_company.name} team,</p>
    <p style="margin:0 0 16px;">Use the one-time passcode (OTP) below to continue your payment to <strong>{company_name_sender}</strong>. This code expires in {expiry_minutes} minutes and can only be used once.</p>

    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;">
      <tr>
        <td style="background-color:#FAFAF8;border:1px dashed #1F7A5C;border-radius:6px;padding:18px 32px;">
          <span style="font-family:'Courier New',monospace;font-size:32px;letter-spacing:10px;color:#14213D;font-weight:bold;">{otp}</span>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 16px;font-family:Arial, sans-serif; font-size:13px; color:#B3412C; background:#FBEEEA; padding:12px 14px; border-radius:6px;">
      Do not share this code with anyone, including anyone claiming to represent {company_name_sender}. Our staff will never call or email you to ask for this code.
    </p>
    """
    return _shell(company_name_sender, support_email, body)


def payment_confirmation_email(company_name_sender, support_email, recipient_company, invoice):
    body = f"""
    <p style="margin:0 0 16px;">Dear {recipient_company.contact_person or recipient_company.name} team,</p>
    <p style="margin:0 0 16px;">We confirm receipt of your payment. Thank you.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border:1px solid #E4E1D8;border-radius:6px;">
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #E4E1D8;font-family:Arial,sans-serif;font-size:13px;color:#6B6656;">Invoice Number</td>
        <td style="padding:14px 18px;border-bottom:1px solid #E4E1D8;font-family:'Courier New',monospace;font-size:13px;text-align:right;">{invoice.invoice_number}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;font-family:Arial,sans-serif;font-size:14px;color:#14213D;font-weight:bold;">Amount Paid</td>
        <td style="padding:14px 18px;font-family:'Courier New',monospace;font-size:18px;text-align:right;color:#1F7A5C;font-weight:bold;">{invoice.currency} {invoice.amount:,.2f}</td>
      </tr>
    </table>
    <p style="margin:0;">This invoice is now marked as paid in our records.</p>
    """
    return _shell(company_name_sender, support_email, body)
