const pdfParse = require('pdf-parse');

const parseResume = async (buffer) => {
  const data = await pdfParse(buffer);
  const text = data.text;

  return {
    name: extractName(text),
    email: extractEmail(text),
    phone: extractPhone(text),
    skills: extractSkills(text),
    education: extractEducation(text),
    experience: extractExperience(text),
    projects: extractProjects(text),
    certifications: extractCertifications(text),
    summary: extractSummary(text)
  };
};

const extractEmail = (text) => {
  const match = text.match(/[\w.-]+@[\w.-]+\.\w{2,}/);
  return match ? match[0] : '';
};

const extractPhone = (text) => {
  const match = text.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  return match ? match[0] : '';
};

const extractName = (text) => {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 5)) {
    if (line.length > 2 && line.length < 50 && /^[A-Za-z\s]+$/.test(line) && !line.toLowerCase().includes('resume') && !line.toLowerCase().includes('curriculum')) {
      return line;
    }
  }
  return lines[0] || '';
};

const SKILLS_KEYWORDS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'rust', 'php', 'ruby', 'swift', 'kotlin',
  'react', 'angular', 'vue', 'next.js', 'nuxt', 'svelte', 'node.js', 'express', 'django', 'flask', 'spring', 'laravel',
  'mongodb', 'postgresql', 'mysql', 'redis', 'sqlite', 'firebase', 'dynamodb', 'cassandra',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'git', 'github', 'gitlab',
  'html', 'css', 'sass', 'tailwind', 'bootstrap', 'graphql', 'rest api', 'microservices', 'linux',
  'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'opencv', 'pandas', 'numpy', 'scikit-learn',
  'figma', 'postman', 'webpack', 'vite', 'jest', 'mocha', 'cypress', 'selenium'
];

const extractSkills = (text) => {
  const lowerText = text.toLowerCase();
  const found = [];

  const skillsSectionMatch = lowerText.match(/skills?[:\s]+([\s\S]*?)(?=\n[A-Z]|\n\n[A-Z]|$)/i);
  if (skillsSectionMatch) {
    const section = skillsSectionMatch[1];
    const tokens = section.split(/[,•|\n\/]/).map(s => s.trim()).filter(s => s.length > 1 && s.length < 30);
    found.push(...tokens.filter(t => t && !/^\d+$/.test(t)));
  }

  SKILLS_KEYWORDS.forEach(skill => {
    if (lowerText.includes(skill) && !found.map(f => f.toLowerCase()).includes(skill)) {
      found.push(skill.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '));
    }
  });

  return [...new Set(found)].slice(0, 25);
};

const extractEducation = (text) => {
  const education = [];
  const educationKeywords = ['bachelor', 'master', 'b.tech', 'm.tech', 'bsc', 'msc', 'phd', 'b.e', 'm.e', 'b.com', 'mba', 'diploma'];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    if (educationKeywords.some(k => line.includes(k))) {
      education.push({
        degree: lines[i],
        institution: lines[i + 1] || '',
        year: extractYear(lines[i] + ' ' + (lines[i + 1] || '') + ' ' + (lines[i + 2] || '')),
        gpa: extractGPA(lines[i] + ' ' + (lines[i + 1] || '') + ' ' + (lines[i + 2] || ''))
      });
    }
  }
  return education.slice(0, 5);
};

const extractYear = (text) => {
  const match = text.match(/\b(19|20)\d{2}\b/);
  return match ? match[0] : '';
};

const extractGPA = (text) => {
  const match = text.match(/(\d\.\d{1,2})\s*(\/\s*\d\.\d{1,2})?/);
  return match ? match[0] : '';
};

const extractExperience = (text) => {
  const experience = [];
  const expKeywords = ['experience', 'work history', 'employment', 'internship', 'intern at'];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  let inSection = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    if (expKeywords.some(k => line.includes(k))) { inSection = true; continue; }
    if (inSection && lines[i].length > 5) {
      experience.push({
        title: lines[i],
        company: lines[i + 1] || '',
        duration: extractDuration(lines[i] + ' ' + (lines[i + 1] || '')),
        description: lines[i + 2] || ''
      });
      if (experience.length >= 4) break;
    }
  }
  return experience;
};

const extractDuration = (text) => {
  const match = text.match(/(\w+ \d{4})\s*[-–]\s*(\w+ \d{4}|present|current)/i);
  return match ? match[0] : '';
};

const extractProjects = (text) => {
  const projects = [];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  let inSection = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    if (line.includes('project')) { inSection = true; continue; }
    if (inSection && lines[i].length > 3 && lines[i].length < 80) {
      const techMatch = lines[i + 1] ? lines[i + 1].match(/[A-Za-z.#+]+(?:\s*,\s*[A-Za-z.#+]+)*/g) : [];
      projects.push({
        name: lines[i],
        description: lines[i + 1] || '',
        technologies: techMatch ? techMatch[0]?.split(',').map(t => t.trim()) : []
      });
      if (projects.length >= 4) break;
    }
  }
  return projects;
};

const extractCertifications = (text) => {
  const certs = [];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  let inSection = false;

  for (const line of lines) {
    if (/certif|award|achievement/i.test(line)) { inSection = true; continue; }
    if (inSection && line.length > 5 && line.length < 100) {
      certs.push(line);
      if (certs.length >= 5) break;
    }
  }
  return certs;
};

const extractSummary = (text) => {
  const match = text.match(/(?:summary|objective|profile|about)[:\s]+([\s\S]*?)(?:\n\n|\n[A-Z])/i);
  return match ? match[1].trim().slice(0, 500) : '';
};

module.exports = { parseResume };
