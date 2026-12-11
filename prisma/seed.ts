/* eslint-disable no-console */
import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

const ARGON_OPTIONS = { type: 2 as const, memoryCost: 19456, timeCost: 2, parallelism: 1 };

const daysAgo = (days: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(12, 0, 0, 0);
  return d;
};

const daysAhead = (days: number) => daysAgo(-days);

async function main() {
  console.log('Seeding Orbit CRM development data...');

  // Validate seed passwords BEFORE clearing any data.
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const demoPassword = process.env.SEED_DEMO_PASSWORD;
  const passwordOk = (p: string | undefined): p is string =>
    !!p && p.length >= 12 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p);
  if (!passwordOk(adminPassword) || !passwordOk(demoPassword)) {
    throw new Error(
      'SEED_ADMIN_PASSWORD and SEED_DEMO_PASSWORD must be set (min 12 chars with upper, lower, digit and symbol). ' +
      'Copy .env.example to .env and set strong local values. Refusing to seed with weak or missing passwords.',
    );
  }

  // Clear in dependency order.
  await prisma.note.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.task.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.company.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  const adminHash = await argon2.hash(adminPassword, ARGON_OPTIONS);
  const demoHash = await argon2.hash(demoPassword, ARGON_OPTIONS);

  const admin = await prisma.user.create({
    data: {
      name: 'Aarav Mehta',
      email: (process.env.SEED_ADMIN_EMAIL ?? 'admin@orbitcrm.dev').toLowerCase(),
      passwordHash: adminHash,
      role: 'ADMIN',
      jobTitle: 'Head of Revenue',
      phone: '+91 98200 11001',
    },
  });

  const manager = await prisma.user.create({
    data: {
      name: 'Priya Sharma',
      email: 'manager@orbitcrm.dev',
      passwordHash: demoHash,
      role: 'SALES_MANAGER',
      jobTitle: 'Sales Manager',
      phone: '+91 98200 11002',
    },
  });

  const reps = await Promise.all(
    [
      { name: 'Rohan Verma', email: 'rohan@orbitcrm.dev', jobTitle: 'Account Executive' },
      { name: 'Neha Kapoor', email: 'neha@orbitcrm.dev', jobTitle: 'Account Executive' },
      { name: 'Karan Iyer', email: 'karan@orbitcrm.dev', jobTitle: 'Sales Development Rep' },
    ].map((u) =>
      prisma.user.create({
        data: { ...u, passwordHash: demoHash, role: 'SALES_REP', phone: '+91 98200 1101' },
      }),
    ),
  );

  const inactiveRep = await prisma.user.create({
    data: {
      name: 'Sana Khan',
      email: 'sana@orbitcrm.dev',
      passwordHash: demoHash,
      role: 'SALES_REP',
      jobTitle: 'Account Executive',
      isActive: false,
    },
  });

  const owners = [manager, ...reps];

  const companyData = [
    { name: 'Aster Labs', industry: 'Technology', website: 'https://asterlabs.io', phone: '+91 80 4123 8890', address: 'Prestige Tech Park, Bengaluru, KA', employeeCount: 320, annualRevenue: 480000000, description: 'Product engineering partner for fintech platforms.' },
    { name: 'Northwind Traders', industry: 'Logistics', website: 'https://northwindtraders.com', phone: '+91 22 6641 2200', address: 'Bandra Kurla Complex, Mumbai, MH', employeeCount: 1450, annualRevenue: 2150000000, description: 'Regional freight and supply chain operator.' },
    { name: 'Bluepeak Health', industry: 'Healthcare', website: 'https://bluepeakhealth.in', phone: '+91 44 4000 7712', address: 'Guindy, Chennai, TN', employeeCount: 780, annualRevenue: 960000000, description: 'Multi-speciality clinic network across South India.' },
    { name: 'Cobalt Retail', industry: 'Retail', website: 'https://cobaltretail.in', phone: '+91 11 4700 3300', address: 'Connaught Place, New Delhi, DL', employeeCount: 2100, annualRevenue: 3400000000, description: 'Fashion and lifestyle retail chain.' },
    { name: 'Vertex Energy', industry: 'Energy', website: 'https://vertexenergy.com', phone: '+91 79 6677 4411', address: 'GIFT City, Gandhinagar, GJ', employeeCount: 540, annualRevenue: 1720000000, description: 'Renewable energy project developer.' },
    { name: 'Lumen Financial', industry: 'Financial Services', website: 'https://lumenfin.com', phone: '+91 40 6800 9900', address: 'Hitec City, Hyderabad, TS', employeeCount: 260, annualRevenue: 720000000, description: 'NBFC focused on SME lending.' },
    { name: 'Orchard Foods', industry: 'Food & Beverage', website: 'https://orchardfoods.in', phone: '+91 20 4900 5511', address: 'Kharadi, Pune, MH', employeeCount: 920, annualRevenue: 1280000000, description: 'Packaged foods manufacturer and distributor.' },
    { name: 'Meridian Media', industry: 'Media', website: 'https://meridianmedia.co', phone: '+91 33 4022 6600', address: 'Salt Lake, Kolkata, WB', employeeCount: 410, annualRevenue: 640000000, description: 'Digital media network and content studio.' },
  ];

  const companies = [];
  for (let i = 0; i < companyData.length; i += 1) {
    companies.push(
      await prisma.company.create({
        data: {
          ...companyData[i],
          ownerId: owners[i % owners.length].id,
          createdAt: daysAgo(300 - i * 28),
        },
      }),
    );
  }

  const contactData = [
    ['Ananya', 'Rao', 'ananya.rao@asterlabs.io', 'VP Engineering', 0, 'Bengaluru, KA'],
    ['Vikram', 'Shetty', 'vikram.shetty@asterlabs.io', 'Procurement Lead', 0, 'Bengaluru, KA'],
    ['Deepa', 'Nair', 'deepa.nair@northwindtraders.com', 'COO', 1, 'Mumbai, MH'],
    ['Arjun', 'Malhotra', 'arjun.malhotra@northwindtraders.com', 'Head of IT', 1, 'Mumbai, MH'],
    ['Kavya', 'Menon', 'kavya.menon@bluepeakhealth.in', 'Director of Operations', 2, 'Chennai, TN'],
    ['Rahul', 'Bose', 'rahul.bose@bluepeakhealth.in', 'CTO', 2, 'Chennai, TN'],
    ['Ishita', 'Sengupta', 'ishita.sengupta@cobaltretail.in', 'Merchandising Head', 3, 'New Delhi, DL'],
    ['Siddharth', 'Jain', 'siddharth.jain@cobaltretail.in', 'CFO', 3, 'New Delhi, DL'],
    ['Meera', 'Pillai', 'meera.pillai@vertexenergy.com', 'Program Director', 4, 'Ahmedabad, GJ'],
    ['Anil', 'Desai', 'anil.desai@vertexenergy.com', 'Head of Procurement', 4, 'Ahmedabad, GJ'],
    ['Tara', 'Kulkarni', 'tara.kulkarni@lumenfin.com', 'Chief Risk Officer', 5, 'Hyderabad, TS'],
    ['Nikhil', 'Ranganathan', 'nikhil.ranganathan@lumenfin.com', 'Head of Digital', 5, 'Hyderabad, TS'],
    ['Pooja', 'Bhatia', 'pooja.bhatia@orchardfoods.in', 'National Sales Head', 6, 'Pune, MH'],
    ['Aditya', 'Ghosh', 'aditya.ghosh@meridianmedia.co', 'Revenue Head', 7, 'Kolkata, WB'],
    ['Riya', 'Chandran', 'riya.chandran@meridianmedia.co', 'Partnerships Lead', 7, 'Kolkata, WB'],
  ] as const;

  const statuses = ['ACTIVE', 'ACTIVE', 'PROSPECT', 'ACTIVE', 'INACTIVE'] as const;
  const contacts = [];
  for (let i = 0; i < contactData.length; i += 1) {
    const [firstName, lastName, email, jobTitle, companyIndex, location] = contactData[i];
    contacts.push(
      await prisma.contact.create({
        data: {
          firstName,
          lastName,
          email,
          jobTitle,
          location,
          companyId: companies[companyIndex].id,
          status: statuses[i % statuses.length],
          ownerId: owners[i % owners.length].id,
          phone: `+91 9${(800000000 + i * 13717).toString().slice(0, 9)}`,
          createdAt: daysAgo(250 - i * 9),
        },
      }),
    );
  }

  const leadData = [
    ['Sanjay', 'Gupta', 'sanjay.gupta@brightpath.io', 'Brightpath Learning', 'WEBSITE', 'NEW', 850000],
    ['Nandini', 'Iyer', 'nandini.iyer@zephyrcloud.com', 'Zephyr Cloud', 'REFERRAL', 'CONTACTED', 1450000],
    ['Harsh', 'Patel', 'harsh.patel@greenfieldagri.in', 'Greenfield Agri', 'EVENT', 'QUALIFIED', 2400000],
    ['Ayesha', 'Siddiqui', 'ayesha.siddiqui@urbanfit.in', 'UrbanFit Studios', 'SOCIAL', 'NEW', 620000],
    ['Manish', 'Tiwari', 'manish.tiwari@railcore.in', 'Railcore Systems', 'COLD_CALL', 'UNQUALIFIED', 300000],
    ['Divya', 'Raman', 'divya.raman@clearvue.ai', 'ClearVue AI', 'EMAIL_CAMPAIGN', 'CONTACTED', 1100000],
    ['Abhishek', 'Chauhan', 'abhishek.chauhan@finlytic.com', 'Finlytic', 'PARTNER', 'QUALIFIED', 3200000],
    ['Sneha', 'Reddy', 'sneha.reddy@medisure.in', 'MediSure Clinics', 'WEBSITE', 'NEW', 780000],
    ['Varun', 'Khanna', 'varun.khanna@stitchly.in', 'Stitchly', 'SOCIAL', 'CONTACTED', 540000],
    ['Lakshmi', 'Subramanian', 'lakshmi.s@agrisense.io', 'AgriSense', 'REFERRAL', 'QUALIFIED', 1950000],
    ['Kabir', 'Ahluwalia', 'kabir.ahluwalia@trailmark.com', 'Trailmark Outdoor', 'EVENT', 'NEW', 980000],
    ['Ritika', 'Bansal', 'ritika.bansal@paidloop.in', 'PaidLoop', 'EMAIL_CAMPAIGN', 'UNQUALIFIED', 260000],
    ['Suresh', 'Kumar', 'suresh.kumar@voltrix.in', 'Voltrix Mobility', 'COLD_CALL', 'CONTACTED', 1650000],
    ['Aditi', 'Joshi', 'aditi.joshi@paperplane.co', 'Paperplane Studio', 'OTHER', 'NEW', 420000],
    ['Yash', 'Thakur', 'yash.thakur@nimbusgrid.com', 'Nimbus Grid', 'PARTNER', 'QUALIFIED', 2750000],
  ] as const;

  const leads = [];
  for (let i = 0; i < leadData.length; i += 1) {
    const [firstName, lastName, email, companyName, source, status, value] = leadData[i];
    leads.push(
      await prisma.lead.create({
        data: {
          firstName,
          lastName,
          email,
          companyName,
          source,
          status,
          value,
          ownerId: owners[i % owners.length].id,
          phone: `+91 9${(700000000 + i * 21731).toString().slice(0, 9)}`,
          jobTitle: ['Founder', 'Head of Ops', 'VP Sales', 'CTO'][i % 4],
          description: i % 3 === 0 ? 'Requested a product walkthrough next week.' : null,
          createdAt: daysAgo(160 - i * 9),
        },
      }),
    );
  }

  const dealData = [
    ['Aster Labs — Platform engineering retainer', 1850000, 'WON', 0, 0, 95],
    ['Northwind Traders — Fleet telematics rollout', 3200000, 'NEGOTIATION', 1, 3, 25],
    ['Bluepeak Health — Patient CRM implementation', 2400000, 'PROPOSAL', 2, 5, 40],
    ['Cobalt Retail — Omnichannel loyalty program', 4100000, 'QUALIFICATION', 3, 7, 75],
    ['Vertex Energy — Field service management', 2750000, 'WON', 4, 9, 150],
    ['Lumen Financial — Loan origination platform', 3600000, 'PROPOSAL', 5, 11, 55],
    ['Orchard Foods — Distributor portal', 1600000, 'WON', 6, 12, 210],
    ['Meridian Media — Ad sales automation', 1950000, 'NEGOTIATION', 7, 13, 18],
    ['Aster Labs — Data warehouse add-on', 950000, 'LOST', 0, 1, 120],
    ['Northwind Traders — Warehouse mobility', 2200000, 'QUALIFICATION', 1, 2, 90],
    ['Bluepeak Health — Teleconsult module', 1300000, 'WON', 2, 4, 60],
    ['Lumen Financial — Risk analytics suite', 2800000, 'LOST', 5, 10, 175],
  ] as const;

  const deals = [];
  for (let i = 0; i < dealData.length; i += 1) {
    const [title, value, stage, companyIndex, contactIndex, closedDaysAgo] = dealData[i];
    const isClosed = stage === 'WON' || stage === 'LOST';
    deals.push(
      await prisma.deal.create({
        data: {
          title,
          value,
          stage,
          companyId: companies[companyIndex].id,
          contactId: contacts[contactIndex].id,
          ownerId: owners[i % owners.length].id,
          expectedCloseDate: isClosed ? daysAgo(closedDaysAgo) : daysAhead(30 + i * 5),
          closedAt: isClosed ? daysAgo(closedDaysAgo) : null,
          lostReason: stage === 'LOST' ? ['Budget deferred to next quarter', 'Chose a lower cost competitor'][i % 2] : null,
          createdAt: daysAgo(closedDaysAgo + 45),
        },
      }),
    );
  }

  const taskData = [
    ['Send revised proposal to Northwind', 'Include the mobility module pricing.', 'HIGH', 'IN_PROGRESS', -2, 0],
    ['Follow up with Bluepeak on security review', 'Security team needs SOC 2 summary.', 'URGENT', 'TODO', 1, 1],
    ['Prepare Cobalt Retail demo workspace', null, 'MEDIUM', 'TODO', 4, 2],
    ['Collect signature from Vertex Energy', 'Contract sent on Monday.', 'HIGH', 'TODO', -5, 3],
    ['Quarterly business review deck for Aster Labs', 'Pull usage and support metrics.', 'MEDIUM', 'IN_PROGRESS', 3, 4],
    ['Call Lumen Financial risk team', null, 'HIGH', 'COMPLETED', -1, 5],
    ['Renewal check-in with Orchard Foods', null, 'LOW', 'TODO', 9, 6],
    ['Update Meridian Media opportunity notes', null, 'LOW', 'COMPLETED', -3, 7],
    ['Qualify Nimbus Grid lead', 'Confirm budget and timeline.', 'URGENT', 'TODO', 0, 8],
    ['Send onboarding checklist to Bluepeak', null, 'MEDIUM', 'COMPLETED', -6, 9],
    ['Draft lost deal analysis for Q3', null, 'MEDIUM', 'IN_PROGRESS', 6, 10],
    ['Schedule product training for Cobalt team', null, 'HIGH', 'TODO', 7, 11],
    ['Verify procurement contacts at Northwind', null, 'MEDIUM', 'COMPLETED', -8, 12],
    ['Prepare invoice for Vertex milestone 2', null, 'HIGH', 'TODO', -1, 13],
    ['Review pipeline coverage with manager', null, 'LOW', 'TODO', 5, 0],
  ] as const;

  for (let i = 0; i < taskData.length; i += 1) {
    const [title, description, priority, status, dueDays, ownerIndex] = taskData[i];
    const owner = i === 14 ? manager : owners[ownerIndex % owners.length];
    await prisma.task.create({
      data: {
        title,
        description,
        priority,
        status,
        dueDate: daysAgo(dueDays),
        completedAt: status === 'COMPLETED' ? daysAgo(Math.abs(dueDays)) : null,
        assigneeId: owner.id,
        dealId: i % 3 === 0 ? deals[i % deals.length].id : null,
        contactId: i % 5 === 0 ? contacts[i % contacts.length].id : null,
        leadId: i % 7 === 0 ? leads[i % leads.length].id : null,
        createdAt: daysAgo(30 - (i % 20)),
      },
    });
  }

  const activityTemplates = [
    ['CALL', 'Discovery call', 'Walked through the platform roadmap and current pain points.'],
    ['EMAIL', 'Proposal follow-up', 'Shared the revised proposal and answered procurement questions.'],
    ['MEETING', 'On-site workshop', 'Ran a two hour workshop with operations and IT stakeholders.'],
    ['NOTE', 'Account update', 'Champion confirmed budget approval for next quarter.'],
    ['CALL', 'Pricing discussion', 'Discussed volume discounts and payment terms.'],
    ['EMAIL', 'Security documentation', 'Sent SOC 2 report and data residency summary.'],
    ['MEETING', 'Executive briefing', 'Presented ROI model to the leadership team.'],
    ['NOTE', 'Competitive intel', 'Incumbent vendor renewal is due in six months.'],
    ['CALL', 'Quarterly check-in', 'Customer is happy with adoption, discussing expansion.'],
    ['EMAIL', 'Renewal reminder', 'Sent renewal summary and next steps.'],
  ] as const;

  for (let i = 0; i < 20; i += 1) {
    const [type, subject, description] = activityTemplates[i % activityTemplates.length];
    const linkedDeal = deals[i % deals.length];
    await prisma.activity.create({
      data: {
        type,
        subject,
        description,
        occurredAt: daysAgo(2 + i * 4),
        userId: owners[i % owners.length].id,
        dealId: i % 2 === 0 ? linkedDeal.id : null,
        contactId: i % 2 === 0 ? linkedDeal.contactId : contacts[i % contacts.length].id,
        companyId: i % 2 === 0 ? linkedDeal.companyId : companies[i % companies.length].id,
        leadId: i % 5 === 0 ? leads[i % leads.length].id : null,
      },
    });
  }

  const noteTargets = contacts.slice(0, 6);
  for (let i = 0; i < noteTargets.length; i += 1) {
    await prisma.note.create({
      data: {
        body: [
          'Prefers async updates by email. Loop in procurement for anything above ₹10L.',
          'Champion changed roles last month. Need to re-qualify the economic buyer.',
          'Very interested in the analytics module. Push for a technical deep dive.',
          'Budget cycle starts in April. Keep the deal warm until then.',
          'Wants a pilot with two teams before a company wide rollout.',
          'Referred us to their sister company — good expansion signal.',
        ][i],
        authorId: owners[i % owners.length].id,
        contactId: noteTargets[i].id,
        createdAt: daysAgo(5 + i * 4),
      },
    });
  }

  // One lead is already converted so conversion metrics have real data.
  const convertible = leads[13];
  const convertedContact = await prisma.contact.create({
    data: {
      firstName: convertible.firstName,
      lastName: convertible.lastName,
      email: convertible.email,
      phone: convertible.phone,
      jobTitle: convertible.jobTitle,
      companyId: companies[6].id,
      status: 'ACTIVE',
      ownerId: convertible.ownerId,
      createdAt: daysAgo(12),
    },
  });
  const convertedDeal = await prisma.deal.create({
    data: {
      title: `${convertible.companyName} — Pilot rollout`,
      value: convertible.value,
      stage: 'PROPOSAL',
      companyId: companies[6].id,
      contactId: convertedContact.id,
      ownerId: convertible.ownerId,
      expectedCloseDate: daysAhead(45),
      createdAt: daysAgo(12),
    },
  });
  await prisma.lead.update({
    where: { id: convertible.id },
    data: {
      status: 'QUALIFIED',
      convertedAt: daysAgo(12),
      convertedContactId: convertedContact.id,
      convertedDealId: convertedDeal.id,
    },
  });
  await prisma.activity.create({
    data: {
      type: 'NOTE',
      subject: 'Lead converted',
      description: `Qualified lead converted to contact ${convertedContact.firstName} ${convertedContact.lastName} with deal "${convertedDeal.title}".`,
      occurredAt: daysAgo(12),
      userId: manager.id,
      leadId: convertible.id,
      contactId: convertedContact.id,
      dealId: convertedDeal.id,
    },
  });

  await prisma.appSetting.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      companyName: 'Orbit CRM',
      companyEmail: 'hello@orbitcrm.dev',
      companyPhone: '+91 80 4567 1200',
      companyAddress: '12th Floor, Prestige Trade Tower, Bengaluru, KA 560001',
      website: 'https://orbitcrm.dev',
      currency: 'INR',
      locale: 'en-IN',
      timezone: 'Asia/Kolkata',
    },
  });

  console.log('Seed complete:');
  console.table({
    users: 1 + 1 + reps.length + 1,
    companies: companies.length,
    contacts: contacts.length + 1,
    leads: leads.length,
    deals: deals.length + 1,
    notes: noteTargets.length,
    inactiveUsers: inactiveRep.email,
    admin: admin.email,
    manager: manager.email,
  });
  console.log('Demo users share SEED_DEMO_PASSWORD. Keep it local; never commit real values.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
