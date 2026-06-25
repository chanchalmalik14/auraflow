require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const nodemailer = require('nodemailer');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Configure Nodemailer transporter (for optional real emails)
let transporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: parseInt(process.env.SMTP_PORT || '587') === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  console.log('Real SMTP email service configured.');
} else {
  console.log('Running in MOCK EMAIL mode. Check the virtual inbox in the dashboard.');
}

// Generate the HTML email template
function createEmailTemplate(name, requirement, trackingId) {
  const openTrackingUrl = `${BASE_URL}/api/track/open/${trackingId}`;
  const clickTrackingUrl = `${BASE_URL}/api/track/click/${trackingId}`;
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AuraFlow AI - Request Confirmation</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #333333;
      margin: 0;
      padding: 0;
      background-color: #f4f6f9;
    }
    .wrapper {
      width: 100%;
      background-color: #f4f6f9;
      padding: 40px 0;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 8px 30px rgba(0,0,0,0.05);
      border: 1px solid #e1e8f0;
    }
    .header {
      background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
      padding: 40px;
      text-align: center;
    }
    .header h1 {
      color: #ffffff;
      margin: 0;
      font-size: 26px;
      font-weight: 700;
      letter-spacing: -0.5px;
    }
    .header p {
      color: #e0e7ff;
      margin: 10px 0 0 0;
      font-size: 16px;
    }
    .content {
      padding: 40px;
      background-color: #ffffff;
    }
    .content h2 {
      margin-top: 0;
      font-size: 20px;
      color: #1f2937;
    }
    .requirement-box {
      background-color: #f3f4f6;
      border-left: 4px solid #4f46e5;
      padding: 15px 20px;
      margin: 25px 0;
      border-radius: 0 8px 8px 0;
    }
    .requirement-label {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #6b7280;
      font-weight: bold;
      margin-bottom: 5px;
    }
    .requirement-text {
      color: #374151;
      font-size: 15px;
      font-style: italic;
      margin: 0;
    }
    .btn-container {
      text-align: center;
      margin: 35px 0 20px;
    }
    .btn {
      display: inline-block;
      background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
      color: #ffffff !important;
      text-decoration: none;
      padding: 14px 30px;
      font-weight: 600;
      font-size: 16px;
      border-radius: 8px;
      box-shadow: 0 4px 15px rgba(79, 70, 229, 0.3);
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .footer {
      background-color: #f9fafb;
      padding: 30px 40px;
      text-align: center;
      border-top: 1px solid #f3f4f6;
      font-size: 13px;
      color: #9ca3af;
    }
    .footer a {
      color: #4f46e5;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <h1>AuraFlow AI</h1>
        <p>Intelligent Workflow Automation</p>
      </div>
      <div class="content">
        <h2>Hi ${name},</h2>
        <p>Thank you for reaching out to us. We have received your inquiry and our team is already reviewing your requirements to tailor the perfect solution.</p>
        
        <div class="requirement-box">
          <div class="requirement-label">Your Submitted Requirement</div>
          <p class="requirement-text">"${requirement}"</p>
        </div>
        
        <p>We've created a custom, interactive simulation workspace for you to explore our capabilities in real-time. Please click the button below to claim your access:</p>
        
        <div class="btn-container">
          <a href="${clickTrackingUrl}" target="_blank" class="btn">Access Platform Demo</a>
        </div>
        
        <p>If you have any questions or would like to modify your submission, feel free to reply directly to this email.</p>
        
        <p>Best regards,<br><strong>Team AuraFlow AI</strong></p>
      </div>
      <div class="footer">
        <p>&copy; 2026 AuraFlow AI Inc. All rights reserved.</p>
        <p>100 Pine Street, Suite 1200, San Francisco, CA 94111</p>
        <p><a href="${clickTrackingUrl}">Manage Subscriptions</a> &bull; <a href="${clickTrackingUrl}">Privacy Policy</a></p>
      </div>
    </div>
  </div>
  
  <!-- Email Open Tracking Pixel -->
  <img src="${openTrackingUrl}" width="1" height="1" alt="" style="display:block; border:none; outline:none; margin: 0; padding: 0;" />
</body>
</html>
  `;
}

// Ensure database is initialized before starting
async function startServer() {
  await db.init();
}

// API Endpoints
  
  // 1. Capture Lead
  app.post('/api/leads', async (req, res) => {
    try {
      const { name, email, phone, company, requirement } = req.body;
      
      if (!name || !email || !phone || !requirement) {
        return res.status(400).json({ error: 'Name, email, phone, and requirement are required fields.' });
      }
      
      // Store lead in Database
      const newLead = await db.leads.create({
        name,
        email,
        phone,
        company,
        requirement
      });
      
      // Create a tracking record for the email
      // We will generate the ID inside db.emails.create
      const emailRecordMock = await db.emails.create({
        leadId: newLead.id,
        recipient: email,
        subject: `Your AuraFlow AI Submission: ${requirement.slice(0, 30)}...`,
        body: '', // Set placeholder, we'll compile it with trackingId in the next step
        targetUrl: `${BASE_URL}/demo.html?name=${encodeURIComponent(name)}&requirement=${encodeURIComponent(requirement)}`
      });
      
      // Generate email body with the correct tracking ID
      const emailBody = createEmailTemplate(name, requirement, emailRecordMock.trackingId);
      
      // Update email with body content
      await db.emails.updateByTrackingId(emailRecordMock.trackingId, {
        body: emailBody
      });
      
      // Attempt to send real email if SMTP configured
      let emailStatus = 'Mock Inbox Only';
      if (transporter) {
        try {
          await transporter.sendMail({
            from: process.env.SMTP_FROM || '"AuraFlow AI" <no-reply@auraflow.ai>',
            to: email,
            subject: emailRecordMock.subject,
            html: emailBody,
          });
          emailStatus = 'Sent successfully via SMTP';
          console.log(`Email successfully sent to ${email} via SMTP.`);
        } catch (smtpError) {
          console.error('SMTP failed, falling back to mock inbox logging:', smtpError.message);
          emailStatus = `SMTP Error: ${smtpError.message} (Logged in Mock Inbox)`;
        }
      }
      
      res.status(201).json({
        success: true,
        message: 'Lead captured and email dispatch logged.',
        emailStatus,
        lead: newLead
      });
      
    } catch (error) {
      console.error('Error in POST /api/leads:', error);
      res.status(500).json({ error: 'An error occurred while creating the lead.' });
    }
  });

  // 2. Fetch Leads
  app.get('/api/leads', async (req, res) => {
    try {
      const leads = await db.leads.getAll();
      res.json(leads);
    } catch (error) {
      console.error('Error fetching leads:', error);
      res.status(500).json({ error: 'Failed to fetch leads.' });
    }
  });

  // 3. Fetch Emails (For Mock Inbox)
  app.get('/api/emails', async (req, res) => {
    try {
      const emails = await db.emails.getAll();
      res.json(emails);
    } catch (error) {
      console.error('Error fetching email history:', error);
      res.status(500).json({ error: 'Failed to fetch emails.' });
    }
  });

  // 4. Fetch Analytics Data
  app.get('/api/analytics', async (req, res) => {
    try {
      const leads = await db.leads.getAll();
      const emails = await db.emails.getAll();
      
      const totalLeads = leads.length;
      const emailsSent = emails.length;
      
      // Calculate Opens
      const emailsOpened = emails.filter(e => e.opened).length;
      const openRate = emailsSent > 0 ? Math.round((emailsOpened / emailsSent) * 100) : 0;
      
      // Calculate Clicks
      const uniqueClicks = emails.filter(e => e.clicks > 0).length;
      const totalClicks = emails.reduce((acc, e) => acc + (e.clicks || 0), 0);
      const clickRate = emailsSent > 0 ? Math.round((totalClicks / emailsSent) * 100) : 0;
      
      res.json({
        totalLeads,
        emailsSent,
        emailsOpened,
        openRate,
        linksClicked: totalClicks, // Total clicks to show the raw scale
        uniqueClicks,              // Unique clicks to understand conversions
        clickRate                  // Click Rate = (Total Clicks / Emails Sent) * 100
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
      res.status(500).json({ error: 'Failed to compute analytics.' });
    }
  });

  // 5. Email Open Tracking Endpoint (Serves 1x1 GIF)
  app.get('/api/track/open/:trackingId', async (req, res) => {
    try {
      const { trackingId } = req.params;
      
      // Try to find the email
      const email = await db.emails.getByTrackingId(trackingId);
      if (email) {
        const updates = {
          opened: true
        };
        // Set openedAt only if it hasn't been set yet
        if (!email.openedAt) {
          updates.openedAt = new Date().toISOString();
        }
        await db.emails.updateByTrackingId(trackingId, updates);
        console.log(`Email tracking pixel loaded for trackingId: ${trackingId}. Recipient: ${email.recipient}`);
      } else {
        console.warn(`Tracking pixel loaded for unknown trackingId: ${trackingId}`);
      }
      
      // Respond with a transparent 1x1 GIF
      const pixelBase64 = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      const pixel = Buffer.from(pixelBase64, 'base64');
      
      res.writeHead(200, {
        'Content-Type': 'image/gif',
        'Content-Length': pixel.length,
        'Cache-Control': 'no-store, no-cache, must-revalidate, private, max-age=0',
        'Pragma': 'no-cache',
        'Expires': '0'
      });
      res.end(pixel);
      
    } catch (error) {
      console.error('Error tracking email open:', error);
      // Fail silently to the requester but serve standard transparent pixel
      const pixelBase64 = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      const pixel = Buffer.from(pixelBase64, 'base64');
      res.writeHead(200, { 'Content-Type': 'image/gif' });
      res.end(pixel);
    }
  });

  // 6. Link Click Tracking Endpoint (Logs and Redirects)
  app.get('/api/track/click/:trackingId', async (req, res) => {
    try {
      const { trackingId } = req.params;
      
      const email = await db.emails.getByTrackingId(trackingId);
      if (email) {
        const updates = {
          clicks: (email.clicks || 0) + 1
        };
        if (!email.clickedAt) {
          updates.clickedAt = new Date().toISOString();
        }
        await db.emails.updateByTrackingId(trackingId, updates);
        console.log(`Link click tracked for trackingId: ${trackingId}. Target redirect: ${email.targetUrl}`);
        
        // Redirect the user to the destination
        res.redirect(email.targetUrl);
      } else {
        console.warn(`Click tracking link used with unknown trackingId: ${trackingId}`);
        res.redirect(`${BASE_URL}/demo.html?error=invalid_link`);
      }
    } catch (error) {
      console.error('Error tracking link click:', error);
      res.redirect(`${BASE_URL}/demo.html?error=internal_server_error`);
    }
  });

// Database initialization & listener for local development
async function startListening() {
  await startServer();
  app.listen(PORT, () => {
    console.log(`=============================================================`);
    console.log(`  Lead Management & Email Tracking system is running!`);
    console.log(`  Local server address: http://localhost:${PORT}`);
    console.log(`  Submit Leads Form:    http://localhost:${PORT}/index.html`);
    console.log(`  Admin Dashboard:      http://localhost:${PORT}/dashboard.html`);
    console.log(`=============================================================`);
  });
}

if (require.main === module) {
  startListening().catch(err => {
    console.error('Critical error during server initialization:', err);
  });
}

module.exports = app;
