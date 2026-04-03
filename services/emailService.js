const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendEmail = async (to, subject, name, propertyTitle, propertyPrice, propertyLocation, language = 'en', additionalData = {}) => {
  const isAmharic = language === 'am';
  
  const subjectLine = isAmharic 
    ? `ስለ ${propertyTitle} መረጃ - ${subject}`
    : subject;
  
  const htmlBody = isAmharic
    ? `
      <div style="font-family: Arial, sans-serif; direction: ltr; text-align: left;">
        <h2>ሰላም ${name}።</h2>
        <p>${subject}።</p>
        
        <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 15px 0;">
          <h3>${propertyTitle}</h3>
          <p><strong>ዋጋ:</strong> ${propertyPrice} ETB</p>
          <p><strong>አካባቢ:</strong> ${propertyLocation}</p>
        </div>
        
        <p>ለተጨማሪ መረጃ፣ የእኛን ድረ-ገፅ ይጎብኙ።</p>
        <p>አመሰላሽ፡ Shega</p>
      </div>
    `
    : `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${name},</h2>
        <p>${subject}.</p>
        
        <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 15px 0;">
          <h3>${propertyTitle}</h3>
          <p><strong>Price:</strong> ${propertyPrice} ETB</p>
          <p><strong>Location:</strong> ${propertyLocation}</p>
        </div>
        
        <p>For more information, visit our website.</p>
        <p>Best regards,<br>Shega</p>
      </div>
    `;

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to,
    subject: subjectLine,
    html: htmlBody
  };

  return transporter.sendMail(mailOptions);
};

module.exports = sendEmail;
