/* Data schema, Tanvi Sable's real resume profile, and localStorage persistence */
window.ResumeData = (function () {
  // Bumped to v2 so browsers immediately replace any previously cached demo data
  const STORAGE_KEY = 'ai_resume_portfolio_builder_v2';
  const SETTINGS_KEY = 'ai_resume_portfolio_settings_v1';

  function uid(prefix) {
    return `${prefix || 'id'}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function createBlankProfile() {
    return {
      template: 'modern',
      portfolioTheme: 'light',
      personal: {
        fullName: '',
        headline: '',
        email: '',
        phone: '',
        location: '',
        website: '',
        linkedin: '',
        github: '',
        availability: 'Open to new opportunities',
        summary: ''
      },
      education: [
        { id: uid('edu'), school: '', degree: '', field: '', start: '', end: '', gpa: '', notes: '' }
      ],
      skills: {
        technical: [],
        tools: [],
        soft: []
      },
      experience: [
        { id: uid('exp'), role: '', company: '', location: '', start: '', end: '', description: '' }
      ],
      projects: [
        { id: uid('prj'), name: '', tech: '', link: '', description: '' }
      ],
      certifications: [],
      achievements: []
    };
  }

  const TANVI_PROFILE = {
    template: 'modern',
    portfolioTheme: 'light',
    personal: {
      fullName: 'Tanvi Sable',
      headline: 'Data Analyst | Business Analyst | BI Developer',
      email: 'tanviwork2002@gmail.com',
      phone: '+91 7840962561',
      location: '',
      website: '',
      linkedin: '',
      github: '',
      availability: 'Open to Data Analyst, Business Analyst & BI Developer Roles',
      summary: 'Data Analyst with experience in business analysis and BI development who turns messy data into KPI dashboards, data models and decisions in Power BI, SQL, Excel, Tableau and Python. Works with stakeholders on defining requirements, metrics and business insights, and builds ETL, DAX and Power Query solutions. Cut manual reporting effort by 20–26% with VBA and Power Automate, and built LLM + n8n workflows.'
    },
    education: [
      {
        id: 'edu_tanvi_1',
        school: 'Government College of Engineering Jalgaon',
        degree: 'B.Tech',
        field: '',
        start: 'June 2020',
        end: 'June 2024',
        gpa: '',
        notes: ''
      }
    ],
    skills: {
      technical: [
        'Power BI (Desktop and Service)',
        'DAX',
        'Power Query (M)',
        'Data Modeling',
        'Custom Visuals',
        'Dashboard Design',
        'KPI Reporting',
        'SQL (Joins, Subqueries, CTEs, Window Functions, Aggregations, Query Optimization)',
        'Python (Pandas, NumPy, Matplotlib, Seaborn)',
        'ETL',
        'Data Preparation',
        'Data Transformation',
        'Data Cleaning',
        'EDA',
        'Data Validation',
        'Data Reconciliation',
        'Ad-hoc Analysis',
        'Statistical Analysis'
      ],
      tools: [
        'Tableau',
        'Power Platform',
        'Power Apps',
        'Power Automate',
        'SharePoint Sites',
        'Microsoft Fabric',
        'Azure',
        'Advanced Excel',
        'Pivot Tables',
        'Lookup functions',
        'Macros (VBA)',
        'Google Sheets',
        'MS Office Suite',
        'AI Agents',
        'n8n',
        'LLM Workflows',
        'OpenAI',
        'Microsoft Copilot',
        'Claude',
        'Generative AI',
        'Prompt Engineering',
        'Python Script Automation',
        'Web Scraping',
        'Selenium',
        'BeautifulSoup',
        'Requests'
      ],
      soft: [
        'Business Analysis',
        'Defining Requirements',
        'Requirements Gathering',
        'Stakeholder Collaboration',
        'Metrics',
        'Business Insights',
        'Reporting Solutions',
        'Business Intelligence (BI)',
        'Decision-making Support',
        'Forecasting',
        'Variance Analysis',
        'Agile Methodology',
        'Design Thinking'
      ]
    },
    experience: [
      {
        id: 'exp_tanvi_1',
        role: 'Content Creator (Freelancer)',
        company: 'Topmate',
        location: 'Remote',
        start: 'Jan 2026',
        end: 'Present',
        description: 'Recognized as a Top 1% mentor on Topmate, mentoring 40+ freshers and career switchers on resumes, portfolio, roadmaps and interview preparation. Publish analytics content on LinkedIn for an audience of 10k+ followers.'
      },
      {
        id: 'exp_tanvi_2',
        role: 'Data Processing Analyst',
        company: 'Testrig Technologies',
        location: 'Pune',
        start: 'Nov 2025',
        end: 'Dec 2025',
        description: 'Reduced manual reporting effort by 26% by automating Excel-based workflows and macros, and improved delivery efficiency by 20% by streamlining the extraction-to-reporting process.\nPerformed end-to-end data analysis on 50,000+ records using Advanced Excel and SQL, delivering business insights to stakeholders. Wrote SQL queries for data preparation: clean, aggregate and validate the data.'
      },
      {
        id: 'exp_tanvi_3',
        role: 'Junior Data Analyst',
        company: 'Novarties Tech System',
        location: 'Pune',
        start: 'Jul 2024',
        end: 'Oct 2025',
        description: 'Developed and maintained 10+ Power BI dashboards and data models using DAX measures and Power Query. Worked with cross-functional teams on defining requirements and the metrics and KPIs for each report before building dashboards.\nCross-checked Power BI KPIs against source data using SQL to keep reports consistent; improved data accuracy by 15% through cleaning, validation and preprocessing.'
      },
      {
        id: 'exp_tanvi_4',
        role: 'AI and Automation Experience',
        company: 'Independent',
        location: '',
        start: '',
        end: '',
        description: 'Built an AI data analyst agent using LLM (OpenAI) and n8n, integrated with CSV and Gmail, that reads business data, answers questions and emails analysis with key insights; reduced repetitive tasks by 30–40%.\nDeveloped a Python web scraping script (BeautifulSoup, Requests) to collect job postings and extract in-demand skills, automating job market research. Created a Selenium bot that reads a CSV file and fills Google Forms automatically.'
      }
    ],
    projects: [
      {
        id: 'prj_tanvi_1',
        name: 'Bank Loan Insights and Risk Dashboard',
        tech: 'Excel, SQL, Power BI',
        link: '',
        description: 'Analysed 38.58K loan records, finding a 13.82% charge-off rate on a $436M portfolio; built an interactive dashboard and validated all KPIs against SQL outputs.'
      },
      {
        id: 'prj_tanvi_2',
        name: 'Healthcare Operations and Patient Flow Analytics',
        tech: 'Power BI, Power Automate',
        link: '',
        description: 'Analysed 50K+ patient records across 5 departments, flagging General Medicine as highest risk (14-min wait, 20% no-show); automated reminders and weekly reports with Power Automate.'
      },
      {
        id: 'prj_tanvi_3',
        name: 'Sales Insight and Regional Revenue Analytics',
        tech: 'Python, Power BI',
        link: '',
        description: 'Cleaned and analysed 64K+ orders and $1.2B revenue in Python, found California led sales and the West Region had the top margin (37.5%), flagged a seasonal anomaly.'
      }
    ],
    certifications: [
      { id: 'cert_tanvi_1', name: 'SQL (Gold Badge)', issuer: 'HackerRank', year: '' },
      { id: 'cert_tanvi_2', name: 'Data Analytics', issuer: 'Microsoft and LinkedIn', year: '' }
    ],
    achievements: [
      { id: 'ach_tanvi_1', text: 'Recognized as a Top 1% mentor on Topmate, mentoring 40+ freshers and career switchers on resumes, portfolio, roadmaps and interview preparation.' },
      { id: 'ach_tanvi_2', text: 'Published analytics content on LinkedIn for an audience of 10k+ followers.' }
    ]
  };

  const SAMPLES = {
    tanvi: {
      meta: {
        label: 'Tanvi Sable',
        initials: 'TS',
        color: 'linear-gradient(135deg,#4f46e5,#06b6d4)',
        subtitle: 'Data Analyst | Business Analyst | BI Developer'
      },
      data: TANVI_PROFILE
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadProfile() {
    try {
      // Remove legacy v1 sample key so no fictional demo data persists
      localStorage.removeItem('ai_resume_portfolio_builder_v1');
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.personal) {
          return mergeDefaults(parsed);
        }
      }
    } catch (e) { /* ignore storage errors */ }
    return clone(TANVI_PROFILE);
  }

  function mergeDefaults(data) {
    const base = createBlankProfile();
    return {
      template: data.template || base.template,
      portfolioTheme: data.portfolioTheme || base.portfolioTheme,
      personal: Object.assign({}, base.personal, data.personal || {}),
      education: Array.isArray(data.education) ? data.education : [],
      skills: {
        technical: Array.isArray(data.skills && data.skills.technical) ? data.skills.technical : [],
        tools: Array.isArray(data.skills && data.skills.tools) ? data.skills.tools : [],
        soft: Array.isArray(data.skills && data.skills.soft) ? data.skills.soft : []
      },
      experience: Array.isArray(data.experience) ? data.experience : [],
      projects: Array.isArray(data.projects) ? data.projects : [],
      certifications: Array.isArray(data.certifications) ? data.certifications : [],
      achievements: Array.isArray(data.achievements) ? data.achievements : []
    };
  }

  function saveProfile(profile) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch (e) { /* ignore quota errors */ }
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return { provider: 'builtin', apiKey: '' };
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) { /* ignore */ }
  }

  function getSample(key) {
    return SAMPLES[key] ? clone(SAMPLES[key].data) : clone(TANVI_PROFILE);
  }

  function getInitials(name) {
    if (!name) return 'TS';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  return {
    uid,
    SAMPLES,
    TANVI_PROFILE,
    createBlankProfile,
    mergeDefaults,
    loadProfile,
    saveProfile,
    loadSettings,
    saveSettings,
    getSample,
    getInitials
  };
})();
