export type BuildGroup = 'Services' | 'Software' | 'Web Apps';

export type EmblemVariant =
  | 'workflow'
  | 'operations'
  | 'document'
  | 'data'
  | 'landflow'
  | 'tax'
  | 'business'
  | 'crm'
  | 'inventory'
  | 'payroll'
  | 'school'
  | 'clinic'
  | 'billing'
  | 'subscription'
  | 'webapp'
  | 'website'
  | 'ecommerce'
  | 'booking'
  | 'android';

export interface BuildItem {
  id: string;
  name: string;
  group: BuildGroup;
  emblem: EmblemVariant;
  shortDescription: string;
  description: string;
  whatYouGet: string[];
  timeline: string;
  bestFor: string;
  scenarios: string[];
  sampleFlow: string[];
  popular?: boolean;
  featured?: boolean;
}

export interface OutcomeItem {
  slug: string;
  title: string;
  category: BuildGroup;
  clientContext: string;
  summary: string;
  challenge: string;
  solution: string;
  results: { value: string; label: string }[];
  relatedBuildId: string;
  relatedBuildName: string;
  deliverables: string[];
}

export interface ProcessStep {
  number: string;
  title: string;
  duration: string;
  description: string;
  outputs: string[];
}

export interface StatItem {
  value: string;
  label: string;
}

export const BUILD_GROUPS: BuildGroup[] = ['Services', 'Software', 'Web Apps'];

export const BUILDS: BuildItem[] = [
  // Services (4)
  {
    id: 'ai-workflow-automation',
    featured: true,
    name: 'AI Workflow Automation',
    group: 'Services',
    emblem: 'workflow',
    shortDescription: 'End-to-end automated pipelines that capture leads, route approvals, and send follow-ups without manual chasing.',
    description:
      'Replace repetitive hand-offs across email, forms, spreadsheets, and internal messaging with dependable automated workflows. Every run is logged, retry-safe, and designed so your team handles exceptions instead of copying data.',
    whatYouGet: [
      'Process audit and workflow blueprint',
      'Multi-step automated trigger and routing logic',
      'Human-in-the-loop approval checkpoints',
      'Error alerts and fallback retry handling',
      'Team handover guide and walkthrough session',
    ],
    timeline: '2 – 4 weeks',
    bestFor: 'Growing agencies, consultancies, and operations-heavy teams',
    scenarios: [
      'New inquiry arrives, gets qualified, logged, and assigned automatically.',
      'Overdue invoices trigger polite tiered reminders without staff tracking.',
      'Signed contracts kick off onboarding checklists and welcome emails.',
    ],
    sampleFlow: ['Trigger received', 'Validate & classify', 'Route decision', 'Execute & notify'],
    popular: true,
  },
  {
    id: 'operations-automation',
    name: 'Operations Automation',
    group: 'Services',
    emblem: 'operations',
    shortDescription: 'Connect sales, delivery, finance, and reporting so daily operations run on predictable rails.',
    description:
      'We eliminate bottlenecks between departments by syncing orders, statuses, tasks, and weekly summaries automatically. Owners get clarity without asking every manager for an update.',
    whatYouGet: [
      'Cross-department bottleneck map',
      'Automated task creation and SLA escalations',
      'Scheduled executive status summaries',
      'Centralized exception queue for manual review',
      'Post-launch stability tuning',
    ],
    timeline: '3 – 6 weeks',
    bestFor: 'Distribution businesses, multi-branch operators, and service firms',
    scenarios: [
      'Daily branch sales roll up into a morning summary every day.',
      'Stock dips automatically open draft purchase requests.',
      'Delayed fulfillment steps escalate before clients complain.',
    ],
    sampleFlow: ['Collect updates', 'Apply business rules', 'Escalate gaps', 'Publish digest'],
  },
  {
    id: 'document-processing',
    name: 'Document Processing',
    group: 'Services',
    emblem: 'document',
    shortDescription: 'Extract structured data from invoices, PDFs, receipts, and scanned forms with verification rules.',
    description:
      'Stop re-typing paper forms and PDF attachments into accounting sheets or databases. Our pipelines read, normalize, cross-check totals, and flag uncertain fields for quick human review.',
    whatYouGet: [
      'Document intake from email, upload, or shared folder',
      'Structured field extraction and format normalization',
      'Line-item math and duplicate detection checks',
      'Confidence threshold routing for manual verification',
      'Clean CSV, spreadsheet, or database export',
    ],
    timeline: '2 – 5 weeks',
    bestFor: 'Accounting practices, logistics teams, and real estate offices',
    scenarios: [
      'Supplier invoices convert into verified ledger rows automatically.',
      'ID and application packets organize into indexed client folders.',
      'Monthly bank statements reconcile against issued receipts.',
    ],
    sampleFlow: ['Ingest file', 'Extract fields', 'Verify totals', 'Export record'],
  },
  {
    id: 'data-automation',
    name: 'Data Automation',
    group: 'Services',
    emblem: 'data',
    shortDescription: 'Clean, merge, validate, and sync business datasets on schedule so numbers stay trustworthy.',
    description:
      'Scattered spreadsheets and mismatched exports slow down decisions. We build scheduled data pipelines that deduplicate records, enforce naming rules, and keep reports accurate around the clock.',
    whatYouGet: [
      'Automated scheduled data sync jobs',
      'Deduplication and validation rule sets',
      'Historical snapshot archiving',
      'Schema change and failed-run notifications',
      'Clear documentation for future maintenance',
    ],
    timeline: '2 – 4 weeks',
    bestFor: 'Finance leads, e-commerce teams, and multi-channel businesses',
    scenarios: [
      'Order exports across sales channels merge into one clean dataset.',
      'Weekly inventory counts reconcile with warehouse logs.',
      'Customer lists stay clean before outreach campaigns run.',
    ],
    sampleFlow: ['Fetch sources', 'Clean & merge', 'Validate rules', 'Archive & sync'],
  },

  // Software (10)
  {
    id: 'landflow-ai',
    featured: true,
    name: 'LandFlow AI',
    group: 'Software',
    emblem: 'landflow',
    shortDescription: 'Structured land plot, deed tracking, verification, and buyer workflow software for real estate teams.',
    description:
      'LandFlow AI brings scattered plot maps, mutation records, deed histories, and installment schedules into one calm, searchable workspace. Built specifically for land developers and property advisories operating in Bangladesh.',
    whatYouGet: [
      'Plot and parcel inventory with ownership timeline',
      'Deed, mutation, and document verification checklist',
      'Buyer reservation, installment, and receipt tracking',
      'Automated payment due alerts and status updates',
      'Role-based access for legal, sales, and management',
    ],
    timeline: '4 – 8 weeks',
    bestFor: 'Land developers, real estate agencies, and legal verification teams',
    scenarios: [
      'Legal teams trace every plot document status before handover.',
      'Sales reps share accurate availability without double-booking plots.',
      'Buyers receive scheduled installment reminders and clean receipts.',
    ],
    sampleFlow: ['Register parcel', 'Verify deeds', 'Assign buyer', 'Track installments'],
    popular: true,
  },
  {
    id: 'd4s-tax-intelligence',
    name: 'D4S Tax Intelligence',
    group: 'Software',
    emblem: 'tax',
    shortDescription: 'Client document collection, VAT/tax return tracking, deadline calendars, and audit-ready filing logs.',
    description:
      'Designed for tax consultants and VAT advisory practices managing dozens or hundreds of corporate clients. Track missing documents, filing stages, challan records, and monthly deadlines in one reliable system.',
    whatYouGet: [
      'Client profile vault with registration and period records',
      'Monthly VAT and annual tax return workflow board',
      'Automated missing-document follow-up reminders',
      'Challan and submission receipt archive',
      'Partner review checklist and filing history',
    ],
    timeline: '4 – 7 weeks',
    bestFor: 'VAT consultancies, tax practitioners, and accounting firms',
    scenarios: [
      'Firms see which clients still owe purchase invoices before deadline week.',
      'Every submitted return stays linked with its receipt and reviewer sign-off.',
      'Staff spend time advising clients instead of chasing attachments.',
    ],
    sampleFlow: ['Open period', 'Collect files', 'Review draft', 'File & archive'],
    popular: true,
  },
  {
    id: 'business-management-software',
    name: 'Business Management Software',
    group: 'Software',
    emblem: 'business',
    shortDescription: 'Unified internal software for orders, projects, expenses, staff tasks, and owner summaries.',
    description:
      'When off-the-shelf tools feel cramped or disconnected, we craft tailored business management software shaped around how your company actually operates—clean screens, fast entry, and clear ownership.',
    whatYouGet: [
      'Custom modules aligned to your core workflow',
      'Order, expense, and task lifecycle tracking',
      'Role-based permissions for staff and managers',
      'Printable reports and exportable spreadsheets',
      'Responsive web access on desktop and phone',
    ],
    timeline: '5 – 10 weeks',
    bestFor: 'SMEs replacing spreadsheets and disconnected chat threads',
    scenarios: [
      'Managers approve expenses and purchase requests from mobile.',
      'Every customer order shows live stage, assignee, and balance.',
      'Monthly performance summaries export cleanly in seconds.',
    ],
    sampleFlow: ['Capture job', 'Assign team', 'Log costs', 'Close & report'],
  },
  {
    id: 'crm-client-portal',
    featured: true,
    name: 'CRM & Client Portal',
    group: 'Software',
    emblem: 'crm',
    shortDescription: 'Lead pipeline tracking paired with a branded client portal for files, updates, and approvals.',
    description:
      'Turn scattered inquiries into structured deals, then hand every won client a calm private portal where they can track progress, upload documents, approve milestones, and view invoices.',
    whatYouGet: [
      'Lead capture, follow-up schedule, and deal stages',
      'Branded client login area with project visibility',
      'Shared file uploads and milestone sign-off',
      'Automated follow-up and deadline notifications',
      'Activity history for every account',
    ],
    timeline: '4 – 8 weeks',
    bestFor: 'Agencies, consultancies, legal firms, and B2B service providers',
    scenarios: [
      'Clients check project progress without sending status messages.',
      'Sales teams never lose a warm inquiry buried in inbox threads.',
      'Approvals and documents stay tied directly to each project.',
    ],
    sampleFlow: ['Capture lead', 'Convert deal', 'Share portal', 'Approve milestone'],
    popular: true,
  },
  {
    id: 'inventory-and-pos',
    name: 'Inventory & POS',
    group: 'Software',
    emblem: 'inventory',
    shortDescription: 'Fast point-of-sale checkout synced with real-time stock, suppliers, and multi-branch transfers.',
    description:
      'Keep shelves accurate across every branch and warehouse. Ring up sales quickly, scan or search SKUs, handle returns cleanly, and catch low-stock items before you run out.',
    whatYouGet: [
      'Fast counter POS screen with receipt printing',
      'Real-time stock ledger across branches and warehouses',
      'Supplier purchase orders and goods-received logs',
      'Low-stock threshold alerts and transfer requests',
      'Daily closing cash and profit summary',
    ],
    timeline: '4 – 8 weeks',
    bestFor: 'Retail chains, pharmacies, hardware stores, and wholesalers',
    scenarios: [
      'Branch managers request stock transfers with two taps.',
      'End-of-day cash reconciliation finishes in minutes.',
      'Owners see fast-moving and slow-moving SKUs clearly.',
    ],
    sampleFlow: ['Receive stock', 'Ring up sale', 'Adjust ledger', 'Close shift'],
  },
  {
    id: 'hr-and-payroll',
    name: 'HR & Payroll',
    group: 'Software',
    emblem: 'payroll',
    shortDescription: 'Employee records, attendance, leave requests, salary runs, and payslips without spreadsheet errors.',
    description:
      'Simplify monthly payroll and people operations. Manage employee profiles, track shifts and leave balances, apply allowances or deductions accurately, and generate clean payslips every cycle.',
    whatYouGet: [
      'Employee directory with contracts and documents',
      'Attendance tracking and leave approval workflow',
      'Configurable salary structure, bonus, and deductions',
      'One-click monthly payslip generation',
      'Payroll summary export for bank disbursement',
    ],
    timeline: '4 – 8 weeks',
    bestFor: 'Companies with 15 to 500 staff across offices or branches',
    scenarios: [
      'Leave approvals update remaining balances automatically.',
      'Monthly payroll calculations complete without manual formula fixes.',
      'Employees receive clean digital payslips on payday.',
    ],
    sampleFlow: ['Log attendance', 'Approve leave', 'Compute salary', 'Issue payslips'],
  },
  {
    id: 'school-management',
    name: 'School Management',
    group: 'Software',
    emblem: 'school',
    shortDescription: 'Admissions, student attendance, fee collection, exam results, and parent notices in one place.',
    description:
      'Give administrators, teachers, and parents a structured platform for daily school operations. Reduce paper register work while making fee tracking, grade cards, and announcements effortless.',
    whatYouGet: [
      'Student admissions, sections, and guardian records',
      'Daily attendance and automated absence notices',
      'Tuition fee invoicing, due tracking, and receipts',
      'Exam marks entry and formatted result sheets',
      'Role-based access for admin, teachers, and guardians',
    ],
    timeline: '5 – 9 weeks',
    bestFor: 'Schools, coaching centers, training institutes, and colleges',
    scenarios: [
      'Accounts staff spot pending tuition fees by class immediately.',
      'Teachers enter marks once and generate clean report cards.',
      'Guardians receive timely notices for events and dues.',
    ],
    sampleFlow: ['Enroll student', 'Track attendance', 'Collect fees', 'Publish results'],
  },
  {
    id: 'clinic-management',
    name: 'Clinic Management',
    group: 'Software',
    emblem: 'clinic',
    shortDescription: 'Appointments, patient queues, digital prescriptions, lab notes, and billing built for speed.',
    description:
      'Keep reception calm and doctors focused on patients. Manage serials, follow-up visits, prescription templates, basic pharmacy or diagnostic billing, and clean patient visit histories.',
    whatYouGet: [
      'Doctor schedule and appointment serial management',
      'Fast patient intake and searchable visit history',
      'Printable prescription and follow-up note builder',
      'Consultation, test, and receipt billing desk',
      'SMS/WhatsApp appointment reminder hooks',
    ],
    timeline: '4 – 8 weeks',
    bestFor: 'Private clinics, diagnostic centers, and specialist chambers',
    scenarios: [
      'Reception manages walk-in and pre-booked serials cleanly.',
      'Doctors pull past prescriptions and notes in one click.',
      'Patients get timely reminders to reduce missed slots.',
    ],
    sampleFlow: ['Book serial', 'Check in patient', 'Record visit', 'Issue receipt'],
  },
  {
    id: 'billing-software',
    name: 'Billing Software',
    group: 'Software',
    emblem: 'billing',
    shortDescription: 'Quotations, branded invoices, partial payments, tax lines, and overdue follow-up tracking.',
    description:
      'Get paid faster with consistent invoicing and zero guesswork. Convert quotes into invoices, record bank or mobile payments, issue clean PDF receipts, and monitor receivables at a glance.',
    whatYouGet: [
      'Quote-to-invoice conversion with line items and tax',
      'Branded printable PDF invoices and payment receipts',
      'Partial payment, advance, and credit note support',
      'Aging receivables view with due reminders',
      'Monthly revenue and tax summary exports',
    ],
    timeline: '2 – 5 weeks',
    bestFor: 'Service firms, freelancers, agencies, and B2B suppliers',
    scenarios: [
      'Approved quotations turn into numbered invoices immediately.',
      'Partial installments automatically recalculate remaining balance.',
      'Accountants export clean monthly billing logs.',
    ],
    sampleFlow: ['Send quote', 'Issue invoice', 'Record payment', 'Reconcile ledger'],
  },
  {
    id: 'subscription-software',
    name: 'Subscription Software',
    group: 'Software',
    emblem: 'subscription',
    shortDescription: 'Recurring plans, member renewals, grace periods, access gating, and churn visibility.',
    description:
      'Built for businesses charging monthly or annual retainers, memberships, or software plans. Automate billing cycles, renewal reminders, pause/upgrade requests, and member access control.',
    whatYouGet: [
      'Flexible monthly, quarterly, and annual plan tiers',
      'Automated renewal invoices and reminder sequences',
      'Grace period handling and access status rules',
      'Upgrade, downgrade, and pause management',
      'Renewal and cancellation reason tracking',
    ],
    timeline: '4 – 8 weeks',
    bestFor: 'SaaS founders, membership clubs, ISP/utility services, and retainers',
    scenarios: [
      'Upcoming renewals trigger friendly invoices before expiry.',
      'Expired accounts enter a clean grace period before pause.',
      'Teams track active vs. renewing accounts without spreadsheets.',
    ],
    sampleFlow: ['Select plan', 'Bill cycle', 'Renew access', 'Review retention'],
  },

  // Web Apps (5)
  {
    id: 'custom-web-app-development',
    name: 'Custom Web App Development',
    group: 'Web Apps',
    emblem: 'webapp',
    shortDescription: 'Purpose-built browser applications engineered for reliability, fast load times, and clean UX.',
    description:
      'From internal operations tools to customer-facing software products, we architect, design, and ship custom web apps that scale smoothly across desktop and mobile browsers.',
    whatYouGet: [
      'Architecture plan and interactive screen flows',
      'Responsive front-end and dependable back-end API',
      'Authentication, roles, and data validation',
      'Automated deployment and backup setup',
      'Clean maintainable codebase with handover',
    ],
    timeline: '4 – 10 weeks',
    bestFor: 'Founders and teams building a custom digital product',
    scenarios: [
      'Turn a proven spreadsheet process into a multi-user web app.',
      'Launch a focused MVP ready for paying customers.',
      'Modernize a slow legacy portal into a crisp web application.',
    ],
    sampleFlow: ['Scope MVP', 'Design flows', 'Build & test', 'Launch & support'],
    popular: true,
  },
  {
    id: 'website-development',
    name: 'Website Development',
    group: 'Web Apps',
    emblem: 'website',
    shortDescription: 'Fast, mobile-first business websites engineered to earn trust and convert inquiries.',
    description:
      'Your website should load fast, explain what you do plainly, and make booking or contacting you effortless. We build tailored multi-page sites with crisp motion, clear hierarchy, and clean structure.',
    whatYouGet: [
      'Multi-page layout designed for your brand voice',
      'Mobile-first responsiveness and smooth micro-motion',
      'Clear inquiry or booking conversion flow',
      'On-page SEO metadata and fast asset delivery',
      'Easy content structure ready for future updates',
    ],
    timeline: '2 – 4 weeks',
    bestFor: 'Studios, agencies, consultants, and growing businesses',
    scenarios: [
      'Replace an outdated template with a credible custom site.',
      'Present multiple services clearly with dedicated pages.',
      'Capture qualified inquiries directly from mobile visitors.',
    ],
    sampleFlow: ['Structure pages', 'Craft UI', 'Tune speed', 'Deploy live'],
  },
  {
    id: 'ecommerce',
    name: 'E-commerce',
    group: 'Web Apps',
    emblem: 'ecommerce',
    shortDescription: 'Clean online storefronts with fast product browsing, cart checkout, and order tracking.',
    description:
      'Sell physical or digital products with a storefront built for mobile shoppers. Manage catalog variants, coupons, delivery zones, cash-on-delivery or online payments, and order status updates.',
    whatYouGet: [
      'Mobile-first storefront and fast category filtering',
      'Product variants, stock sync, and promo rules',
      'Streamlined checkout with delivery zone pricing',
      'Order management screen for packing and dispatch',
      'Customer order status confirmation notifications',
    ],
    timeline: '3 – 6 weeks',
    bestFor: 'D2C brands, retail stores, and specialty product sellers',
    scenarios: [
      'Mobile visitors browse and place orders in under a minute.',
      'Dispatch teams filter pending, packed, and delivered orders.',
      'Stock updates automatically when orders confirm.',
    ],
    sampleFlow: ['Browse catalog', 'Place order', 'Pack & ship', 'Confirm delivery'],
  },
  {
    id: 'booking-system',
    name: 'Booking System',
    group: 'Web Apps',
    emblem: 'booking',
    shortDescription: 'Time-slot scheduling, availability rules, conflict prevention, and instant confirmations.',
    description:
      'Stop trading ten messages to pick a meeting or service time. Let clients view real availability in their timezone, pick a slot, submit details, and receive instant confirmation.',
    whatYouGet: [
      'Custom availability windows and buffer times',
      'Timezone-aware slot selection with double-book protection',
      'Multi-step intake questions with validation',
      'Automated confirmation and reschedule links',
      'Clean booking log for your team',
    ],
    timeline: '2 – 4 weeks',
    bestFor: 'Consultants, clinics, salons, venues, and service studios',
    scenarios: [
      'Prospects self-book 30-minute discovery calls cleanly.',
      'Staff block holidays and buffer times with zero overlap.',
      'Customers receive clear reference IDs and prep notes.',
    ],
    sampleFlow: ['Pick service', 'Choose slot', 'Confirm details', 'Send reminder'],
  },
  {
    id: 'android-app',
    name: 'Android App',
    group: 'Web Apps',
    emblem: 'android',
    shortDescription: 'Reliable Android apps for field staff, delivery teams, customers, and mobile operations.',
    description:
      'Put your workflow right in the hands of field teams and customers. Clean navigation, offline-friendly form queues, photo capture, and dependable sync back to your main system.',
    whatYouGet: [
      'Intuitive Android interface sized for one-hand use',
      'Offline-tolerant data entry and automatic sync',
      'Push notification support for timely tasks',
      'API integration with your web system or CRM',
      'Release build preparation and testing checklist',
    ],
    timeline: '5 – 10 weeks',
    bestFor: 'Field sales teams, delivery networks, and consumer services',
    scenarios: [
      'Sales reps log visits and orders even on weak connections.',
      'Delivery riders capture proof-of-delivery cleanly.',
      'Customers reorder and track status right from their phone.',
    ],
    sampleFlow: ['Field capture', 'Queue offline', 'Sync server', 'Notify team'],
  },
];

export const OUTCOMES: OutcomeItem[] = [
  {
    slug: 'vat-firm-automation',
    title: 'VAT & Tax Firm Filing Automation',
    category: 'Software',
    clientContext: 'Dhaka VAT & Corporate Tax Practice · 140+ Active Clients',
    summary:
      'Moved monthly document collection, return status tracking, and challan archiving out of scattered spreadsheets and chat threads into D4S Tax Intelligence.',
    challenge:
      'Every filing week, consultants spent days manually checking which clients sent purchase invoices, which returns waited for partner review, and where submitted receipts were saved.',
    solution:
      'We deployed a tailored D4S Tax Intelligence workspace with automated period checklists, missing-document reminder workflows, reviewer sign-off stages, and a searchable submission vault.',
    results: [
      { value: '18 hrs', label: 'Saved per week during filing cycles' },
      { value: '0', label: 'Missed monthly deadlines post-launch' },
      { value: '140+', label: 'Client accounts organized in one view' },
    ],
    relatedBuildId: 'd4s-tax-intelligence',
    relatedBuildName: 'D4S Tax Intelligence',
    deliverables: [
      'Client period tracker & document checklist',
      'Automated follow-up reminder sequence',
      'Partner review & approval stage log',
      'Searchable challan and receipt archive',
    ],
  },
  {
    slug: 'landflow-deed-pipeline',
    title: 'Real Estate Plot & Deed Verification',
    category: 'Software',
    clientContext: 'Regional Land Development Group · 3 Active Projects',
    summary:
      'Replaced paper plot binders and manual installment ledgers with LandFlow AI so legal, sales, and management work from one accurate source.',
    challenge:
      'Double-booking risks during busy launch weeks and slow manual checks across mutation papers delayed buyer handovers and frustrated management.',
    solution:
      'Built a structured parcel ledger with live reservation status, verification checklists per deed document, installment schedules, and automated receipt generation.',
    results: [
      { value: '3×', label: 'Faster deed verification turnaround' },
      { value: '100%', label: 'Reservation accuracy across sales reps' },
      { value: '45%', label: 'Fewer overdue installment follow-ups' },
    ],
    relatedBuildId: 'landflow-ai',
    relatedBuildName: 'LandFlow AI',
    deliverables: [
      'Interactive plot status inventory',
      'Legal deed & mutation verification board',
      'Buyer installment schedule & receipt log',
      'Role permissions for sales and legal teams',
    ],
  },
  {
    slug: 'lead-to-onboarding-automation',
    title: 'Automated Lead Routing & Onboarding',
    category: 'Services',
    clientContext: 'B2B Advisory & Service Agency · Dhaka & Remote',
    summary:
      'Connected website inquiries, qualification rules, consultation scheduling, and client onboarding checklists into one unattended workflow.',
    challenge:
      'High-intent inquiries sat unanswered for hours over evenings and weekends because routing depended on one manager manually reading emails.',
    solution:
      'Implemented an AI workflow automation pipeline that captures submissions, categorizes project scope, assigns the right lead owner, sends instant confirmation, and opens the onboarding board.',
    results: [
      { value: '<2 min', label: 'Average inquiry response acknowledgement' },
      { value: '2.1×', label: 'More booked discovery calls completed' },
      { value: '11 hrs', label: 'Admin time recovered every week' },
    ],
    relatedBuildId: 'ai-workflow-automation',
    relatedBuildName: 'AI Workflow Automation',
    deliverables: [
      'Automated intake classification & routing',
      'Instant confirmation & prep note delivery',
      'Follow-up reminders for pending proposals',
      'Onboarding checklist automation on close',
    ],
  },
  {
    slug: 'multi-branch-inventory-sync',
    title: 'Multi-Branch Inventory & POS Rollout',
    category: 'Software',
    clientContext: 'Specialty Retail Chain · 4 Dhaka Branches',
    summary:
      'Unified counter checkout, warehouse stock transfers, supplier purchase orders, and daily closing cash summaries across all branches.',
    challenge:
      'Each branch maintained separate daily sheets, causing unexpected stockouts on popular SKUs and slow end-of-week reconciliation for the owner.',
    solution:
      'Rolled out Inventory & POS with live shared stock levels, two-step branch transfer approvals, low-stock threshold alerts, and clean daily closing reports.',
    results: [
      { value: '62%', label: 'Drop in surprise stockout incidents' },
      { value: '10 min', label: 'Daily shift closing across branches' },
      { value: '4×', label: 'Faster stock transfer coordination' },
    ],
    relatedBuildId: 'inventory-and-pos',
    relatedBuildName: 'Inventory & POS',
    deliverables: [
      'Fast counter POS interface & receipts',
      'Shared warehouse & branch stock ledger',
      'Transfer request & approval workflow',
      'Low-stock alerts & daily summary exports',
    ],
  },
  {
    slug: 'clinic-scheduling-intake',
    title: 'Clinic Serial Booking & Patient Intake',
    category: 'Web Apps',
    clientContext: 'Multi-Doctor Outpatient Clinic · Gulshan, Dhaka',
    summary:
      'Streamlined appointment requests, serial pacing, digital patient intake, and reminder messages so reception stays calm during peak hours.',
    challenge:
      'Overlapping phone bookings and missing follow-up records led to crowded waiting rooms and stressed front-desk staff.',
    solution:
      'Shipped a mobile-first booking system paired with fast reception check-in and doctor schedule controls to prevent double-booking and clarify wait times.',
    results: [
      { value: '38%', label: 'Fewer missed appointments via reminders' },
      { value: '50%', label: 'Faster front-desk patient check-in' },
      { value: '24/7', label: 'Self-service slot booking availability' },
    ],
    relatedBuildId: 'booking-system',
    relatedBuildName: 'Booking System',
    deliverables: [
      'Doctor schedule & slot rules engine',
      'Mobile-friendly patient booking flow',
      'Confirmation IDs & reschedule support',
      'Reception daily serial queue sheet',
    ],
  },
];

export const PROCESS_STEPS: ProcessStep[] = [
  {
    number: '01',
    title: 'Listen & Map',
    duration: 'Week 1',
    description:
      'We start with a focused 30-minute consultation to understand where work slows down, what repeats manually, and what a calm outcome looks like for your team.',
    outputs: [
      'Plain-language scope summary',
      'Workflow bottleneck map',
      'Clear timeline and milestone plan',
    ],
  },
  {
    number: '02',
    title: 'Design the System',
    duration: 'Week 1 – 2',
    description:
      'Before writing production code, we lay out screen flows, data structure, approval checkpoints, and edge-case rules so nothing surprises you mid-build.',
    outputs: [
      'Interactive screen and data blueprint',
      'Role permissions and access outline',
      'Confirmation of deliverables and cost',
    ],
  },
  {
    number: '03',
    title: 'Build in Calm Increments',
    duration: 'Weeks 2 – 6',
    description:
      'We build in focused weekly milestones you can actually click through and test with real examples—not vague status slides.',
    outputs: [
      'Working preview links each milestone',
      'Data migration or import testing',
      'Mobile and desktop verification passes',
    ],
  },
  {
    number: '04',
    title: 'Launch & Hand Over',
    duration: 'Launch Week + Beyond',
    description:
      'We train your team, wire up monitoring and fallback paths, verify backups, and stay close through the first real-world cycles after go-live.',
    outputs: [
      'Production launch and smoke checks',
      'Team walkthrough and clear documentation',
      'Post-launch tuning and support window',
    ],
  },
];

export const HOME_STATS: StatItem[] = [
  { value: '19', label: 'Services, software & web builds' },
  { value: '30 min', label: 'Free discovery consultation' },
  { value: 'Dhaka', label: 'Built in Bangladesh, shipping globally' },
  { value: '24/7', label: 'Systems designed to run after hours' },
];

export const FOUNDER = {
  initials: 'SS',
  role: 'Founder · Design For Solution',
  location: 'Dhaka, Bangladesh',
  expertiseLine:
    'Expertise spans AI automation and modern web development, building from freelancer to agency to software company.',
  bio:
    'D4S Platform grew out of hands-on delivery for real businesses—solving repetitive operational headaches first, then turning repeatable wins into dependable software products. Every engagement stays direct, plain-spoken, and focused on outcomes your team actually feels after logging off.',
  principles: [
    {
      title: 'Clarity before complexity',
      text: 'Simple flows survive real teams. We remove steps before automating them.',
    },
    {
      title: 'Built to keep working',
      text: 'Every system includes clear fallback paths, validation, and readable logs so nothing fails silently.',
    },
    {
      title: 'Direct ownership',
      text: 'No noisy account layers—you collaborate directly with the people designing and shipping your build.',
    },
  ],
};

export const POPULAR_BUILD_IDS = [
  'ai-workflow-automation',
  'landflow-ai',
  'd4s-tax-intelligence',
  'crm-client-portal',
  'custom-web-app-development',
];

/**
 * Bidirectional aliases so older links and alternate slugs resolve cleanly.
 */
export const BUILD_ID_ALIASES: Record<string, string> = {
  'ai-automation': 'ai-workflow-automation',
  'workflow-automation': 'ai-workflow-automation',
  'ops-automation': 'operations-automation',
  'doc-processing': 'document-processing',
  'document-ai': 'document-processing',
  'landflow': 'landflow-ai',
  'tax-intelligence': 'd4s-tax-intelligence',
  'd4s-tax': 'd4s-tax-intelligence',
  'business-management': 'business-management-software',
  'erp': 'business-management-software',
  'crm': 'crm-client-portal',
  'client-portal': 'crm-client-portal',
  'inventory': 'inventory-and-pos',
  'inventory-pos': 'inventory-and-pos',
  'pos': 'inventory-and-pos',
  'hr-payroll': 'hr-and-payroll',
  'payroll': 'hr-and-payroll',
  'school': 'school-management',
  'clinic': 'clinic-management',
  'billing': 'billing-software',
  'subscriptions': 'subscription-software',
  'subscription': 'subscription-software',
  'web-app': 'custom-web-app-development',
  'custom-web-app': 'custom-web-app-development',
  'web-development': 'website-development',
  'websites': 'website-development',
  'e-commerce': 'ecommerce',
  'online-store': 'ecommerce',
  'booking': 'booking-system',
  'android': 'android-app',
  'mobile-app': 'android-app',
};

export const OUTCOME_SLUG_ALIASES: Record<string, string> = {
  'vat-automation': 'vat-firm-automation',
  'tax-firm-automation': 'vat-firm-automation',
  'real-estate-landflow': 'landflow-deed-pipeline',
  'landflow': 'landflow-deed-pipeline',
  'lead-automation': 'lead-to-onboarding-automation',
  'retail-inventory-sync': 'multi-branch-inventory-sync',
  'clinic-patient-booking': 'clinic-scheduling-intake',
};

function safeDecodeParam(raw: string): string {
  try {
    return decodeURIComponent(raw).trim().toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

export function resolveBuild(rawId: string): BuildItem | undefined {
  const key = safeDecodeParam(rawId);
  const canonical = BUILD_ID_ALIASES[key] ?? key;
  return BUILDS.find((item) => item.id === canonical);
}

export function resolveOutcome(rawSlug: string): OutcomeItem | undefined {
  const key = safeDecodeParam(rawSlug);
  const canonical = OUTCOME_SLUG_ALIASES[key] ?? key;
  return OUTCOMES.find((item) => item.slug === canonical);
}
