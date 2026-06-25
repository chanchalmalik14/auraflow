const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

// Check environment variables
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('CRITICAL: SUPABASE_URL and SUPABASE_KEY must be defined in your .env file.');
  process.exit(1);
}

// Initialize Supabase Client
const supabase = createClient(supabaseUrl, supabaseKey);

// --- Translation Mappers ---

function mapLeadFromDb(dbLead) {
  if (!dbLead) return null;
  return {
    id: dbLead.id,
    name: dbLead.name,
    email: dbLead.email,
    phone: dbLead.phone,
    company: dbLead.company || '',
    requirement: dbLead.requirement,
    createdAt: dbLead.created_at
  };
}

function mapLeadToDb(lead) {
  if (!lead) return null;
  return {
    id: lead.id,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    company: lead.company || '',
    requirement: lead.requirement,
    created_at: lead.createdAt || new Date().toISOString()
  };
}

function mapEmailFromDb(dbEmail) {
  if (!dbEmail) return null;
  return {
    id: dbEmail.id,
    leadId: dbEmail.lead_id,
    recipient: dbEmail.recipient,
    subject: dbEmail.subject,
    body: dbEmail.body,
    sentAt: dbEmail.sent_at,
    opened: dbEmail.opened,
    openedAt: dbEmail.opened_at,
    clicks: dbEmail.clicks,
    clickedAt: dbEmail.clicked_at,
    trackingId: dbEmail.tracking_id,
    targetUrl: dbEmail.target_url
  };
}

function mapEmailToDb(email) {
  if (!email) return null;
  return {
    id: email.id,
    lead_id: email.leadId,
    recipient: email.recipient,
    subject: email.subject,
    body: email.body,
    sent_at: email.sentAt || new Date().toISOString(),
    opened: email.opened || false,
    opened_at: email.openedAt,
    clicks: email.clicks || 0,
    clicked_at: email.clickedAt,
    tracking_id: email.trackingId,
    target_url: email.targetUrl
  };
}

// --- Seeder Helper ---

function getSeededData() {
  const now = new Date();
  
  const minusMinutes = (m) => new Date(now.getTime() - m * 60 * 1000).toISOString();
  const minusHours = (h) => new Date(now.getTime() - h * 60 * 60 * 1000).toISOString();
  const minusDays = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000).toISOString();

  const leads = [
    {
      id: "lead_tony",
      name: "Tony Stark",
      email: "tony@starkindustries.com",
      phone: "2125550111",
      company: "Stark Industries",
      requirement: "Need premium tracking dashboard for Jarvis log feeds.",
      createdAt: minusMinutes(15)
    },
    {
      id: "lead_rahul",
      name: "Rahul Sharma",
      email: "rahul@gmail.com",
      phone: "9876543210",
      company: "ABC Pvt Ltd",
      requirement: "Need AI automation for custom sales sequences.",
      createdAt: minusHours(1)
    },
    {
      id: "lead_sarah",
      name: "Sarah Connor",
      email: "sarah.c@cyberdyne.io",
      phone: "2065550143",
      company: "Cyberdyne Systems",
      requirement: "Optimize database migration scripts and sync schedules.",
      createdAt: minusHours(4)
    },
    {
      id: "lead_bruce",
      name: "Bruce Wayne",
      email: "bruce@waynecorp.com",
      phone: "3125550198",
      company: "Wayne Enterprises",
      requirement: "Requesting custom security workflow automation integration.",
      createdAt: minusDays(1)
    }
  ];

  const makeBody = (name, req, trackId) => {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AuraFlow AI - Request Confirmation</title>
  <style>
    body { font-family: 'Segoe UI', sans-serif; line-height: 1.6; color: #333333; margin: 0; padding: 0; background-color: #f4f6f9; }
    .wrapper { width: 100%; background-color: #f4f6f9; padding: 30px 0; }
    .container { max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e1e8f0; box-shadow: 0 4px 15px rgba(0,0,0,0.05); }
    .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 30px; text-align: center; color: white; }
    .header h1 { margin: 0; font-size: 22px; }
    .content { padding: 30px; }
    .requirement-box { background-color: #f3f4f6; border-left: 4px solid #4f46e5; padding: 12px 16px; margin: 20px 0; border-radius: 0 6px 6px 0; }
    .btn-container { text-align: center; margin: 25px 0; }
    .btn { display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff !important; text-decoration: none; padding: 12px 24px; font-weight: 600; border-radius: 6px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <h1>AuraFlow AI Proposal</h1>
      </div>
      <div class="content">
        <h3>Hi ${name},</h3>
        <p>Thank you for submitting your requirements. Here is a review of your request:</p>
        <div class="requirement-box">
          <p style="margin: 0; font-style: italic;">"${req}"</p>
        </div>
        <p>Click the link below to access your dynamic proposal dashboard:</p>
        <div class="btn-container">
          <a href="http://localhost:3000/api/track/click/${trackId}" target="_blank" class="btn">Access Platform Demo</a>
        </div>
        <p>Best regards,<br>Team AuraFlow AI</p>
      </div>
    </div>
  </div>
  <img src="http://localhost:3000/api/track/open/${trackId}" width="1" height="1" style="display:none;" />
</body>
</html>`;
  };

  const emails = [
    {
      id: "email_tony",
      leadId: "lead_tony",
      recipient: "tony@starkindustries.com",
      subject: "Your AuraFlow AI Submission: Need premium tracking dashboard...",
      body: makeBody("Tony Stark", "Need premium tracking dashboard for Jarvis log feeds.", "a3b83b3e-e67c-4731-bf55-829d5b400001"),
      sentAt: minusMinutes(15),
      opened: true,
      openedAt: minusMinutes(14),
      clicks: 3,
      clickedAt: minusMinutes(12),
      trackingId: "a3b83b3e-e67c-4731-bf55-829d5b400001",
      targetUrl: "http://localhost:3000/demo.html?name=Tony%20Stark&requirement=Need%20premium%20tracking%20dashboard%20for%20Jarvis%20log%20feeds."
    },
    {
      id: "email_rahul",
      leadId: "lead_rahul",
      recipient: "rahul@gmail.com",
      subject: "Your AuraFlow AI Submission: Need AI automation...",
      body: makeBody("Rahul Sharma", "Need AI automation for custom sales sequences.", "a3b83b3e-e67c-4731-bf55-829d5b400002"),
      sentAt: minusHours(1),
      opened: true,
      openedAt: minusMinutes(50),
      clicks: 1,
      clickedAt: minusMinutes(45),
      trackingId: "a3b83b3e-e67c-4731-bf55-829d5b400002",
      targetUrl: "http://localhost:3000/demo.html?name=Rahul%20Sharma&requirement=Need%20AI%20automation%20for%20custom%20sales%20sequences."
    },
    {
      id: "email_sarah",
      leadId: "lead_sarah",
      recipient: "sarah.c@cyberdyne.io",
      subject: "Your AuraFlow AI Submission: Optimize database migration...",
      body: makeBody("Sarah Connor", "Optimize database migration scripts and sync schedules.", "a3b83b3e-e67c-4731-bf55-829d5b400003"),
      sentAt: minusHours(4),
      opened: true,
      openedAt: minusHours(3.5),
      clicks: 0,
      clickedAt: null,
      trackingId: "a3b83b3e-e67c-4731-bf55-829d5b400003",
      targetUrl: "http://localhost:3000/demo.html?name=Sarah%20Connor&requirement=Optimize%20database%20migration%20scripts%20and%20sync%20schedules."
    },
    {
      id: "email_bruce",
      leadId: "lead_bruce",
      recipient: "bruce@waynecorp.com",
      subject: "Your AuraFlow AI Submission: Requesting custom security...",
      body: makeBody("Bruce Wayne", "Requesting custom security workflow automation integration.", "a3b83b3e-e67c-4731-bf55-829d5b400004"),
      sentAt: minusDays(1),
      opened: false,
      openedAt: null,
      clicks: 0,
      clickedAt: null,
      trackingId: "a3b83b3e-e67c-4731-bf55-829d5b400004",
      targetUrl: "http://localhost:3000/demo.html?name=Bruce%20Wayne&requirement=Requesting%20custom%20security%20workflow%20automation%20integration."
    }
  ];

  return { leads, emails };
}

// --- Database Operations ---

async function init() {
  try {
    // Check if the database has any leads
    const { data: leads, error } = await supabase.from('leads').select('id').limit(1);
    
    if (error) {
      console.error('Error verifying Supabase connection:', error.message);
      throw error;
    }
    
    if (leads.length === 0) {
      console.log('Supabase tables are empty. Seeding database with mock records...');
      const seed = getSeededData();
      
      const dbLeads = seed.leads.map(mapLeadToDb);
      const dbEmails = seed.emails.map(mapEmailToDb);
      
      // Seed Leads
      const { error: leadErr } = await supabase.from('leads').insert(dbLeads);
      if (leadErr) {
        console.error('Error seeding leads to Supabase:', leadErr.message);
        throw leadErr;
      }
      
      // Seed Emails
      const { error: emailErr } = await supabase.from('emails').insert(dbEmails);
      if (emailErr) {
        console.error('Error seeding emails to Supabase:', emailErr.message);
        throw emailErr;
      }
      
      console.log('Supabase seeded successfully!');
    } else {
      console.log('Supabase connected successfully. Found existing leads.');
    }
  } catch (error) {
    console.error('Failed to initialize database connection to Supabase:', error.message);
    throw error;
  }
}

const db = {
  init,
  
  leads: {
    async create(leadData) {
      const id = crypto.randomBytes(8).toString('hex');
      const dbLead = {
        id,
        name: leadData.name,
        email: leadData.email,
        phone: leadData.phone,
        company: leadData.company || '',
        requirement: leadData.requirement,
        created_at: new Date().toISOString()
      };
      
      const { data, error } = await supabase
        .from('leads')
        .insert(dbLead)
        .select()
        .single();
        
      if (error) {
        console.error('Error inserting lead to Supabase:', error.message);
        throw error;
      }
      return mapLeadFromDb(data);
    },

    async getAll() {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (error) {
        console.error('Error fetching leads from Supabase:', error.message);
        throw error;
      }
      return data.map(mapLeadFromDb);
    },

    async getById(id) {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .eq('id', id)
        .single();
        
      if (error) {
        if (error.code === 'PGRST116') return null; // No rows found
        console.error('Error fetching lead from Supabase:', error.message);
        throw error;
      }
      return mapLeadFromDb(data);
    }
  },

  emails: {
    async create(emailData) {
      const id = crypto.randomBytes(8).toString('hex');
      const trackingId = crypto.randomUUID();
      const dbEmail = {
        id,
        lead_id: emailData.leadId,
        recipient: emailData.recipient,
        subject: emailData.subject,
        body: emailData.body || '',
        sent_at: new Date().toISOString(),
        opened: false,
        opened_at: null,
        clicks: 0,
        clicked_at: null,
        tracking_id: trackingId,
        target_url: emailData.targetUrl || '/demo.html'
      };
      
      const { data, error } = await supabase
        .from('emails')
        .insert(dbEmail)
        .select()
        .single();
        
      if (error) {
        console.error('Error inserting email to Supabase:', error.message);
        throw error;
      }
      return mapEmailFromDb(data);
    },

    async getAll() {
      const { data, error } = await supabase
        .from('emails')
        .select('*')
        .order('sent_at', { ascending: false });
        
      if (error) {
        console.error('Error fetching emails from Supabase:', error.message);
        throw error;
      }
      return data.map(mapEmailFromDb);
    },

    async getByTrackingId(trackingId) {
      const { data, error } = await supabase
        .from('emails')
        .select('*')
        .eq('tracking_id', trackingId)
        .single();
        
      if (error) {
        if (error.code === 'PGRST116') return null; // No rows found
        console.error('Error fetching email by trackingId from Supabase:', error.message);
        throw error;
      }
      return mapEmailFromDb(data);
    },

    async updateByTrackingId(trackingId, updates) {
      const dbUpdates = {};
      if (updates.opened !== undefined) dbUpdates.opened = updates.opened;
      if (updates.openedAt !== undefined) dbUpdates.opened_at = updates.openedAt;
      if (updates.clicks !== undefined) dbUpdates.clicks = updates.clicks;
      if (updates.clickedAt !== undefined) dbUpdates.clicked_at = updates.clickedAt;
      if (updates.body !== undefined) dbUpdates.body = updates.body;
      
      try {
        const { data, error } = await supabase
          .from('emails')
          .update(dbUpdates)
          .eq('tracking_id', trackingId)
          .select()
          .single();
          
        if (error) {
          if (error.code === 'PGRST116') return null; // No rows found
          throw error;
        }
        return mapEmailFromDb(data);
      } catch (err) {
        console.error('Error updating email in Supabase:', err.message);
        return null;
      }
    }
  }
};

module.exports = db;
