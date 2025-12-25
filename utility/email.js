const htmlToText = require('html-to-text');
const pug = require('pug');
const sgMail = require('@sendgrid/mail');

// Set API key once at module load (best practice)
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// Only require nodemailer once (for dev)
const nodemailer = require('nodemailer');

module.exports = class Email {
  constructor(user, url) {
    this.to = user.email;
    this.firstName = user.name.split(' ')[0];
    this.url = url;
    this.from = `Moh Zandi <${process.env.EMAIL_FROM}>`;
  }

  async send(template, subject) {
    // 1. Render HTML from Pug template
    const html = pug.renderFile(`${__dirname}/../views/email/${template}.pug`, {
      firstName: this.firstName,
      url: this.url,
      subject,
    });

    // 2. Email options (same for both environments)
    const mailOptions = {
      from: this.from,
      to: this.to,
      subject,
      html,
      text: htmlToText.convert(html),
    };

    // 3. Send via SendGrid in production, Nodemailer in dev
    if (process.env.NODE_ENV === 'production') {
      await sgMail.send(mailOptions);
    } else {
      // Development: use Mailtrap, Gmail, etc.
      const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        auth: {
          user: process.env.EMAIL_USERNAME,
          pass: process.env.EMAIL_PASSWORD,
        },
      });
      await transporter.sendMail(mailOptions);
    }
  }

  async sendWelcome() {
    await this.send('welcome', 'Welcome to the Natours family!');
  }

  async sendPasswordReset() {
    await this.send('passwordReset', 'Your password reset token (valid for 10 minutes)');
  }
};

// const nodemailer = require('nodemailer');
// const htmlToText = require('html-to-text');
// const pug = require('pug');
// const sgMail = require('@sendgrid/mail');
// sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// module.exports = class Email {
//   constructor(user, url) {
//     this.to = user.email;
//     this.firstName = user.name.split(' ')[0];
//     this.url = url;
//     this.from = `Moh Zandi <${process.env.EMAIL_FROM}>`;
//   }

//   newTransport() {
//     if (process.env.NODE_ENV === 'production') {
//       return nodemailer.createTransport({
//         service: 'SendGrid',
//         auth: {
//           user: process.env.SENDGRID_USERNAME,
//           pass: process.env.SENDGRID_PASSWORD,
//         },
//       });
//     }
//     return nodemailer.createTransport({
//       host: process.env.EMAIL_HOST,
//       port: process.env.EMAIL_PORT,

//       auth: {
//         user: process.env.EMAIL_USERNAME,
//         pass: process.env.EMAIL_PASSWORD,
//       },
//     });
//   }

//   // Inside the Email class, replace the send() method with this:
//   async send(template, subject) {
//     const html = pug.renderFile(`${__dirname}/../views/email/${template}.pug`, {
//       firstName: this.firstName,
//       url: this.url,
//       subject,
//     });

//     const mailOptions = {
//       from: this.from,
//       to: this.to,
//       subject,
//       html,
//       text: htmlToText.convert(html),
//     };

//     if (process.env.NODE_ENV === 'production') {
//       await sgMail.send(mailOptions);
//     } else {
//       // Fall back to Nodemailer in development (e.g. Mailtrap)
//       const nodemailer = require('nodemailer');
//       const transporter = nodemailer.createTransport({
//         host: process.env.EMAIL_HOST,
//         port: process.env.EMAIL_PORT,
//         auth: {
//           user: process.env.EMAIL_USERNAME,
//           pass: process.env.EMAIL_PASSWORD,
//         },
//       });
//       await transporter.sendMail(mailOptions);
//     }
//   }

//   async sendWelcome() {
//     await this.send('welcome', 'welcome to the natours family');
//   }
//   async sendPasswordReset() {
//     await this.send('passwordReset', 'your password reset token (valid for 10 minutes)');
//   }
// };

// //'/media/mohamad/System/1.SAVE/MERN/3.React/1.React/Apps/FULLSTACK/backend/views/email/base.pug'\n
