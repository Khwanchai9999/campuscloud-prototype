import type { Assignment, Company, Course, DB, Deployment, DepVersion, HistIntern, Notification, Opportunity, Project, ResearchResult, StudentSkill, Submission, User, VerifyRequest, Evidence, SubStatus, Visibility, SourceKind } from './types'
import { CAREERS, SKILLS, SKILL_CATS } from './catalog'
import { daysFrom } from './util'
import { genLogs } from './sim'

export const CURRENT_YEAR = 2569
export const CURRENT_SEM = 1

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

const NAMES: [string, string, string, string][] = [
  ['นภัสสร', 'ใจดี', 'Napatsorn', 'Jaidee'], ['ธนกฤต', 'ศรีสุข', 'Thanakrit', 'Srisuk'], ['พิมพ์ชนก', 'แสงทอง', 'Pimchanok', 'Saengthong'], ['ชยพล', 'วัฒนา', 'Chayaphon', 'Wattana'],
  ['กัญญารัตน์', 'บุญมี', 'Kanyarat', 'Boonmee'], ['ภูริทัต', 'รุ่งเรือง', 'Phuritat', 'Rungruang'], ['ณัฐธิดา', 'จันทร์เพ็ญ', 'Natthida', 'Chanphen'], ['วรเมธ', 'สุขสันต์', 'Woramet', 'Suksan'],
  ['อรุณี', 'ทองคำ', 'Arunee', 'Thongkham'], ['ปกรณ์', 'มั่นคง', 'Pakorn', 'Mankhong'], ['สุพิชชา', 'เพชรรัตน์', 'Supitcha', 'Petcharat'], ['กิตติภพ', 'ใสสะอาด', 'Kittipop', 'Saisa-at'],
  ['ศิรินภา', 'วงศ์ดี', 'Sirinapa', 'Wongdee'], ['อนุชา', 'ประเสริฐ', 'Anucha', 'Prasert'], ['ปิยะธิดา', 'ลิขิต', 'Piyathida', 'Likhit'], ['รัชพล', 'สมบูรณ์', 'Ratchaphon', 'Somboon'],
  ['จิรัชญา', 'เกษมสุข', 'Jiratchaya', 'Kasemsuk'], ['ธีรภัทร', 'อินทร์แก้ว', 'Teeraphat', 'Inkaew'], ['มัลลิกา', 'ชัยชนะ', 'Mallika', 'Chaichana'], ['สิทธิชัย', 'พึ่งพา', 'Sitthichai', 'Phuengpha'],
  ['พรรษพร', 'คำแสน', 'Phatsaporn', 'Khamsaen'], ['เจษฎา', 'ทิพย์มณี', 'Jessada', 'Thipmanee'], ['ฐิติมา', 'ดวงดี', 'Thitima', 'Duangdee'], ['นพดล', 'สายสุวรรณ', 'Noppadon', 'Saisuwan'],
  ['วริศรา', 'เอี่ยมสะอาด', 'Warisara', 'Iamsa-at'], ['คณิน', 'ธรรมรักษ์', 'Khanin', 'Thammarak'], ['ชญาน์นันท์', 'ปัญญาดี', 'Chayanan', 'Panyadee'], ['ภาคิน', 'ศรีวิชัย', 'Phakin', 'Srivichai'],
  ['ธัญญาเรศ', 'แก้วมณี', 'Thanyaret', 'Kaewmanee'], ['วีรภัทร', 'ราชา', 'Weeraphat', 'Racha'],
]
type Persona = { cats: string[]; skills: string[]; interests: string[]; projects: { t: string; d: string; tech: string[]; sk: string[]; repo: string; fw: string }[] }
const PERSONAS: Record<string, Persona> = {
  web: { cats: ['Web Development'], skills: ['html', 'css', 'js', 'react', 'ts', 'tailwind', 'git', 'restapi'], interests: ['Software Development', 'Design'], projects: [
    { t: 'ระบบจองโรงแรมออนไลน์', d: 'เว็บจองห้องพักพร้อมระบบค้นหาและกรองห้อง', tech: ['React', 'TypeScript', 'Tailwind CSS'], sk: ['react', 'ts', 'tailwind', 'js', 'html', 'css'], repo: 'hotel-booking-frontend', fw: 'react' },
    { t: 'เว็บ Portfolio ส่วนตัว', d: 'เว็บแสดงผลงานแบบ Responsive รองรับ Dark mode', tech: ['HTML', 'CSS', 'JavaScript'], sk: ['html', 'css', 'js', 'git'], repo: 'student-portfolio', fw: 'static' },
    { t: 'เว็บประกาศกิจกรรมคณะ', d: 'รวมกิจกรรมภายในคณะพร้อมปฏิทิน', tech: ['Vue', 'JavaScript', 'CSS'], sk: ['vue', 'js', 'css', 'html'], repo: 'campus-event-website', fw: 'vue' },
  ] },
  backend: { cats: ['Backend & Database', 'Web Development'], skills: ['node', 'sql', 'mysql', 'postgres', 'restapi', 'dbdesign', 'git'], interests: ['Software Development'], projects: [
    { t: 'ระบบจัดการสต็อกร้านค้า', d: 'REST API และฐานข้อมูลสำหรับสต็อกสินค้า', tech: ['Node.js', 'PostgreSQL', 'REST API'], sk: ['node', 'postgres', 'restapi', 'sql', 'dbdesign'], repo: 'stock-api', fw: 'generic' },
    { t: 'ระบบยืม-คืนอุปกรณ์ห้องแล็บ', d: 'ออกแบบฐานข้อมูลและ API ยืมคืนอุปกรณ์', tech: ['PHP', 'MySQL'], sk: ['php', 'mysql', 'sql', 'dbdesign'], repo: 'lab-borrow', fw: 'generic' },
    { t: 'API สมุดโทรศัพท์องค์กร', d: 'ออกแบบ API ตามหลัก REST พร้อมเอกสาร', tech: ['Node.js', 'Express', 'MongoDB'], sk: ['node', 'mongo', 'restapi'], repo: 'org-directory-api', fw: 'generic' },
  ] },
  data: { cats: ['Data Analytics'], skills: ['python', 'sql', 'pandas', 'stats', 'dataviz', 'powerbi', 'excel'], interests: ['Data & AI'], projects: [
    { t: 'แดชบอร์ดวิเคราะห์ยอดขาย', d: 'วิเคราะห์ข้อมูลยอดขายและนำเสนอด้วยแดชบอร์ด', tech: ['Python', 'Pandas', 'Power BI'], sk: ['python', 'pandas', 'powerbi', 'dataviz'], repo: 'sales-dashboard', fw: 'generic' },
    { t: 'วิเคราะห์ข้อมูลคุณภาพอากาศ', d: 'EDA ข้อมูล PM2.5 รายจังหวัด', tech: ['Python', 'Pandas', 'Matplotlib'], sk: ['python', 'pandas', 'stats', 'dataviz'], repo: 'weather-dashboard', fw: 'generic' },
    { t: 'รายงาน KPI ด้วย Excel', d: 'สรุป KPI และ Pivot สำหรับธุรกิจขนาดเล็ก', tech: ['Excel', 'SQL'], sk: ['excel', 'sql', 'stats'], repo: 'kpi-report', fw: 'generic' },
  ] },
  ai: { cats: ['AI & Machine Learning'], skills: ['python', 'ml', 'dl', 'nlp', 'tfpt', 'pandas'], interests: ['Data & AI'], projects: [
    { t: 'จำแนกภาพใบไม้ด้วย CNN', d: 'โมเดล Deep Learning จำแนกโรคใบพืช', tech: ['Python', 'TensorFlow'], sk: ['python', 'dl', 'tfpt', 'cv'], repo: 'leaf-cnn', fw: 'generic' },
    { t: 'วิเคราะห์ความรู้สึกรีวิวภาษาไทย', d: 'โมเดล NLP จำแนก Sentiment', tech: ['Python', 'scikit-learn'], sk: ['python', 'nlp', 'ml'], repo: 'thai-sentiment', fw: 'generic' },
    { t: 'ทำนายราคาบ้านด้วย Regression', d: 'เปรียบเทียบโมเดล Regression', tech: ['Python', 'Pandas', 'scikit-learn'], sk: ['python', 'ml', 'pandas'], repo: 'house-price-ml', fw: 'generic' },
  ] },
  net: { cats: ['Network & Infrastructure'], skills: ['netfund', 'cisco', 'linux', 'wireless', 'secfund'], interests: ['Infrastructure & Cloud'], projects: [
    { t: 'ออกแบบเครือข่ายอาคารเรียน', d: 'ออกแบบ VLAN/Subnet ด้วย Packet Tracer', tech: ['Cisco', 'Packet Tracer'], sk: ['cisco', 'netfund'], repo: 'campus-lan', fw: 'generic' },
    { t: 'ติดตั้งเซิร์ฟเวอร์ไฟล์ Linux', d: 'ตั้งค่า Samba/SSH บน Ubuntu Server', tech: ['Linux', 'Bash'], sk: ['linux', 'netfund'], repo: 'file-server-lab', fw: 'generic' },
    { t: 'สำรวจและออกแบบ Wi-Fi อาคาร', d: 'วางแผนจุดกระจายสัญญาณ', tech: ['Wi-Fi', 'Site Survey'], sk: ['wireless', 'netfund'], repo: 'wifi-survey', fw: 'generic' },
  ] },
  cloud: { cats: ['Cloud & DevOps', 'Backend & Database'], skills: ['docker', 'cicd', 'aws', 'linux', 'nginx', 'git', 'k8s'], interests: ['Infrastructure & Cloud'], projects: [
    { t: 'CI/CD สำหรับเว็บแอป', d: 'Pipeline ทดสอบและ Deploy อัตโนมัติ', tech: ['GitHub Actions', 'Docker'], sk: ['cicd', 'docker', 'git'], repo: 'ci-cd-demo', fw: 'react' },
    { t: 'Dockerize ระบบบล็อก', d: 'ห่อแอปด้วย Container + Reverse proxy', tech: ['Docker', 'Nginx'], sk: ['docker', 'nginx', 'linux'], repo: 'blog-docker', fw: 'generic' },
    { t: 'สถาปัตยกรรมบน AWS (เชิงทฤษฎี)', d: 'ออกแบบสถาปัตยกรรมและประเมินต้นทุน', tech: ['AWS'], sk: ['aws'], repo: 'aws-architecture', fw: 'generic' },
  ] },
  sec: { cats: ['Cybersecurity'], skills: ['secfund', 'owasp', 'pentest', 'siem', 'linux', 'netfund'], interests: ['Security'], projects: [
    { t: 'รายงานช่องโหว่ OWASP ในแล็บจำลอง', d: 'ทดสอบช่องโหว่ในสภาพแวดล้อมแล็บที่ได้รับอนุญาต', tech: ['OWASP', 'Burp (Lab)'], sk: ['owasp', 'secfund'], repo: 'owasp-lab-report', fw: 'generic' },
    { t: 'ระบบเฝ้าระวัง Log เบื้องต้น', d: 'รวบรวมและวิเคราะห์ Log ด้วย ELK', tech: ['Linux', 'ELK'], sk: ['siem', 'linux'], repo: 'log-monitor', fw: 'generic' },
    { t: 'Security Hardening Checklist', d: 'เอกสารและสคริปต์ Hardening Ubuntu', tech: ['Linux', 'Bash'], sk: ['secfund', 'linux'], repo: 'hardening-guide', fw: 'generic' },
  ] },
  ux: { cats: ['UX/UI Design', 'Web Development'], skills: ['figma', 'uidesign', 'uxresearch', 'proto', 'html', 'css'], interests: ['Design'], projects: [
    { t: 'ออกแบบแอปจองคิวคลินิก', d: 'User research, Wireframe และ Prototype', tech: ['Figma'], sk: ['figma', 'uxresearch', 'proto', 'uidesign'], repo: 'clinic-app-ux', fw: 'generic' },
    { t: 'Redesign เว็บห้องสมุด', d: 'ปรับปรุง UX เว็บห้องสมุดมหาวิทยาลัย', tech: ['Figma', 'HTML', 'CSS'], sk: ['figma', 'uidesign', 'html', 'css'], repo: 'library-redesign', fw: 'static' },
    { t: 'Design System ย่อยสำหรับคณะ', d: 'ชุด Component และ Token', tech: ['Figma'], sk: ['figma', 'uidesign'], repo: 'faculty-ds', fw: 'generic' },
  ] },
  iot: { cats: ['IoT & Hardware'], skills: ['arduino', 'rpi', 'mqtt', 'embedded', 'python'], interests: ['IoT & Hardware'], projects: [
    { t: 'ระบบรดน้ำอัตโนมัติ', d: 'เซนเซอร์ความชื้นดินและปั๊มน้ำ', tech: ['Arduino', 'MQTT'], sk: ['arduino', 'mqtt', 'embedded'], repo: 'smart-watering', fw: 'generic' },
    { t: 'สถานีวัดอุณหภูมิห้องเซิร์ฟเวอร์', d: 'Raspberry Pi ส่งข้อมูลผ่าน MQTT', tech: ['Raspberry Pi', 'Python', 'MQTT'], sk: ['rpi', 'python', 'mqtt'], repo: 'server-room-temp', fw: 'generic' },
    { t: 'ตู้ล็อกเกอร์อัจฉริยะ', d: 'RFID + ไมโครคอนโทรลเลอร์', tech: ['Arduino', 'Embedded C'], sk: ['arduino', 'embedded'], repo: 'smart-locker', fw: 'generic' },
  ] },
}
const PERSONA_ORDER = ['web', 'backend', 'data', 'ai', 'net', 'cloud', 'sec', 'ux', 'iot', 'web', 'data', 'cloud', 'ai', 'backend', 'sec', 'ux', 'web', 'net', 'data', 'iot', 'cloud', 'ai', 'backend', 'web', 'ux', 'data', 'sec', 'cloud', 'ai']

const hex = (r: () => number, n = 7) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(r() * 16)]).join('')

export function buildSeed(): DB {
  const r = rng(20260101)
  const now = Date.now()
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const D = (n: number) => daysFrom(n, now)

  const depts = [
    { id: 'dept-it', name: 'สาขาเทคโนโลยีสารสนเทศ (ตัวอย่าง)', nameEn: 'Information Technology (Demo)', programs: ['วท.บ. เทคโนโลยีสารสนเทศ', 'วท.บ. เทคโนโลยีสารสนเทศ (ต่อเนื่อง)'] },
    { id: 'dept-cs', name: 'สาขาวิทยาการคอมพิวเตอร์ (ตัวอย่าง)', nameEn: 'Computer Science (Demo)', programs: ['วท.บ. วิทยาการคอมพิวเตอร์'] },
    { id: 'dept-ce', name: 'สาขาวิศวกรรมคอมพิวเตอร์ (ตัวอย่าง)', nameEn: 'Computer Engineering (Demo)', programs: ['วศ.บ. วิศวกรรมคอมพิวเตอร์'] },
  ]

  // ---- users
  const users: User[] = []
  NAMES.forEach((n, i) => {
    const persona = i === 0 ? 'web' : PERSONA_ORDER[(i - 1) % PERSONA_ORDER.length]
    const admission = i < 12 ? 2567 : i < 20 ? 2568 : i < 26 ? 2566 : 2569
    const dept = i % 6 === 5 ? 'dept-cs' : 'dept-it'
    const P = PERSONAS[persona]
    users.push({
      id: `s${String(i + 1).padStart(2, '0')}`, role: 'student', name: `${n[0]} ${n[1]}`, nameEn: `${n[2]} ${n[3]}`,
      email: `${n[2].toLowerCase()}.${n[3].toLowerCase().slice(0, 1)}@student.example.edu`, account: i === 27 ? 'inactive' : 'active',
      deptId: dept, program: depts.find(d => d.id === dept)!.programs[0], sid: `DEMO-${String(admission).slice(2)}${String(i + 1).padStart(3, '0')}`,
      admissionYear: admission, year: CURRENT_YEAR - admission + 1, academicStatus: 'Active',
      bio: i === 0 ? 'นักศึกษา IT ปี 3 สนใจพัฒนาเว็บแอปและการ Deploy ขึ้นคลาวด์ กำลังมองหาโอกาสฝึกงานสาย Frontend/Cloud' : `นักศึกษาที่สนใจด้าน ${P.cats[0]}`,
      intro: i === 0 ? 'ชอบสร้างผลงานจริงและแชร์ให้ผู้อื่นใช้งานได้ ภูมิใจกับระบบจองโรงแรมที่ทำร่วมกับเพื่อน' : `สนใจ ${P.cats[0]} และพร้อมเรียนรู้เทคโนโลยีใหม่`,
      interests: i === 0 ? ['Software Development', 'Infrastructure & Cloud'] : P.interests, preferredCareers: i === 0 ? ['frontend', 'cloud'] : [],
      prefLocation: pick(['กรุงเทพฯ', 'ปทุมธานี', 'นนทบุรี', 'เชียงใหม่', 'ทำงานทางไกล']), prefWork: pick(['hybrid', 'onsite', 'remote'] as const),
      companyDiscovery: i === 0 || r() < 0.55, availability: pick(['internship', 'internship', 'both', 'job'] as const),
      contactPref: 'inapp', shareContact: false, portfolioDefault: 'private',
      notifPrefs: { deploy: true, assignment: true, career: true, email: false }, roadmapDone: [], hue: (i * 47) % 360, persona,
      githubConnected: i === 0 ? false : false, githubUser: '',
    })
  })
  const instr = [
    ['วิชัย', 'พัฒนากุล', 'Wichai', 'Phattanakul', 'ดร.'], ['สุนิสา', 'ธรรมวงศ์', 'Sunisa', 'Thammawong', 'ผศ.ดร.'], ['ประเสริฐ', 'เครือข่ายดี', 'Prasert', 'Khruayaidee', 'อ.'],
    ['มนัสวี', 'คลาวด์ใส', 'Manatsawee', 'Cloudsai', 'ดร.'], ['อภิชาติ', 'ปัญญาประดิษฐ์', 'Apichart', 'Panyaprathit', 'ผศ.'],
  ]
  instr.forEach((n, i) => users.push({
    id: `i0${i + 1}`, role: 'instructor', name: `อ.${n[4] === 'อ.' ? '' : n[4]}${n[0]} ${n[1]}`, nameEn: `Instr. ${n[2]} ${n[3]}`, email: `${n[2].toLowerCase()}.${n[3].toLowerCase().slice(0, 1)}@staff.example.edu`,
    account: 'active', deptId: 'dept-it', hue: 200 + i * 30,
  }))
  users.push({ id: 'a01', role: 'admin', name: 'ผู้ดูแลระบบ (Demo)', nameEn: 'System Admin (Demo)', email: 'admin@staff.example.edu', account: 'active', deptId: 'dept-it', hue: 280 })
  users.push({ id: 'a02', role: 'admin', name: 'เจ้าหน้าที่ศูนย์คอมพิวเตอร์ (Demo)', nameEn: 'IT Center Staff (Demo)', email: 'itcenter@staff.example.edu', account: 'active', deptId: 'dept-it', hue: 160 })
  const depsPre = makeDeps()
  const students = users.filter(u => u.role === 'student')
  const sById = (id: string) => users.find(u => u.id === id)!

  // ---- companies
  const mk = (id: string, name: string, industry: string, loc: string, desc: string, src: Company['sourceTypes'], roles: string[], skillIds: string[], techs: string[], years: string, ver: Company['verification'], hue: number): Company => ({
    id, name, industry, website: `https://${name.toLowerCase().replace(/[^a-z]+/g, '')}.example.com`, location: loc, description: desc, sourceTypes: src, roles, skillIds, techs, years,
    verification: ver, account: 'active', contactName: `คุณ${pick(['สมหญิง', 'วิทยา', 'กมลชนก', 'ศุภชัย'])} (ตัวแทน Demo)`, email: `hr@${name.toLowerCase().replace(/[^a-z]+/g, '')}.example.com`, phone: '02-000-0000',
    updated: D(-Math.floor(r() * 60 + 5)), source: 'ข้อมูลสาธิต (Demonstration data — บริษัทสมมติ)', hue,
  })
  const companies: Company[] = [
    mk('c01', 'NimbusTech Solutions', 'Cloud & SaaS', 'กรุงเทพฯ', 'บริษัทสมมติด้านซอฟต์แวร์บนคลาวด์สำหรับธุรกิจขนาดกลาง', ['historical', 'partner'], ['Frontend Developer', 'Cloud Engineer', 'DevOps Intern'], ['react', 'ts', 'docker', 'aws', 'cicd'], ['React', 'TypeScript', 'Docker', 'AWS'], '2565–2568', 'verified', 215),
    mk('c02', 'ThaiData Insights', 'Data & Analytics', 'ปทุมธานี', 'บริษัทสมมติรับวิเคราะห์ข้อมูลธุรกิจและทำแดชบอร์ด', ['historical', 'partner'], ['Data Analyst', 'BI Developer'], ['sql', 'python', 'powerbi', 'pandas', 'dataviz'], ['Power BI', 'Python', 'SQL'], '2564–2568', 'verified', 160),
    mk('c03', 'Lanna Software Studio', 'Software House', 'เชียงใหม่', 'สตูดิโอพัฒนาซอฟต์แวร์สมมติรับงานเว็บและมือถือ', ['historical'], ['Full-Stack Developer', 'Mobile Developer'], ['js', 'node', 'react', 'flutter', 'postgres'], ['Node.js', 'React', 'Flutter'], '2565–2567', 'verified', 28),
    mk('c04', 'SecureNet Thailand', 'Cybersecurity', 'กรุงเทพฯ', 'บริษัทสมมติด้านที่ปรึกษาความมั่นคงปลอดภัยไซเบอร์', ['historical', 'discovered'], ['SOC Analyst Intern', 'Security Tester'], ['secfund', 'owasp', 'siem', 'linux', 'pentest'], ['ELK', 'Linux', 'OWASP ZAP'], '2566–2568', 'pending', 350),
    mk('c05', 'SmartFarm IoT Co.', 'IoT & AgriTech', 'ปทุมธานี', 'บริษัทสมมติพัฒนาระบบเกษตรอัจฉริยะ', ['historical', 'discovered'], ['IoT Engineer Intern', 'Embedded Developer'], ['arduino', 'mqtt', 'embedded', 'rpi', 'python'], ['Arduino', 'MQTT', 'Raspberry Pi'], '2566–2568', 'pending', 125),
    mk('c06', 'Pixel&Pen Design House', 'Design Agency', 'กรุงเทพฯ', 'เอเจนซีออกแบบประสบการณ์ผู้ใช้สมมติ', ['historical'], ['UX/UI Designer Intern'], ['figma', 'uidesign', 'uxresearch', 'proto'], ['Figma'], '2566–2567', 'unverified', 320),
    mk('c07', 'BlueHarbor Logistics Tech', 'Logistics & Supply Chain', 'สมุทรปราการ', 'บริษัทสมมติด้านระบบบริหารขนส่ง', ['partner', 'historical'], ['Business Analyst', 'Backend Developer', 'IT Support'], ['ba', 'sql', 'node', 'netfund', 'linux'], ['Node.js', 'MySQL', 'Linux'], '2565–2568', 'verified', 190),
    mk('c08', 'Aurora AI Labs', 'AI Research & Products', 'กรุงเทพฯ', 'ห้องวิจัยสมมติด้านโมเดลภาษาและวิชันคอมพิวเตอร์', ['discovered'], ['AI Engineer Intern', 'ML Engineer'], ['python', 'ml', 'dl', 'nlp', 'tfpt'], ['PyTorch', 'Python', 'FastAPI'], '—', 'pending', 265),
  ]
  const cById = (id: string) => companies.find(c => c.id === id)!

  // ---- courses
  const CD: [string, string, string, string, string[], string][] = [
    ['ITD201', 'การโปรแกรมเว็บ', 'Web Programming', 'i01', ['html', 'css', 'js', 'react'], 'พัฒนาเว็บแอปแบบ Responsive'],
    ['ITD202', 'ระบบฐานข้อมูล', 'Database Systems', 'i02', ['sql', 'dbdesign', 'mysql', 'postgres'], 'ออกแบบและสอบถามข้อมูล'],
    ['ITD203', 'เครือข่ายคอมพิวเตอร์', 'Computer Networks', 'i03', ['netfund', 'cisco', 'linux'], 'พื้นฐานเครือข่ายและการออกแบบ'],
    ['ITD301', 'คลาวด์และ DevOps', 'Cloud Computing & DevOps', 'i04', ['docker', 'cicd', 'git', 'nginx'], 'การ Deploy และปฏิบัติการระบบ'],
    ['ITD302', 'วิศวกรรมซอฟต์แวร์', 'Software Engineering', 'i01', ['agile', 'ba', 'git', 'techwrite'], 'กระบวนการพัฒนาซอฟต์แวร์แบบทีม'],
    ['ITD303', 'การวิเคราะห์ข้อมูล', 'Data Analytics', 'i02', ['python', 'pandas', 'stats', 'dataviz'], 'วิเคราะห์และนำเสนอข้อมูล'],
    ['ITD401', 'ปัญญาประดิษฐ์และการเรียนรู้ของเครื่อง', 'Intro to AI & ML', 'i05', ['python', 'ml', 'nlp'], 'พื้นฐาน AI/ML'],
    ['ITD402', 'ความมั่นคงปลอดภัยสารสนเทศ', 'Information Security', 'i03', ['secfund', 'owasp', 'linux'], 'หลักการและแล็บความปลอดภัย'],
  ]
  const courses: Course[] = CD.map((c, i) => ({
    id: `co${i + 1}`, code: c[0], name: c[1], nameEn: c[2], desc: c[5], deptId: 'dept-it', year: CURRENT_YEAR, sem: CURRENT_SEM, instructorId: c[3], status: 'open', studentIds: [], skillIds: c[4], hue: (i * 43 + 200) % 360,
  }))
  const personaCourse: Record<string, number[]> = { web: [0, 4], backend: [1, 4], data: [5, 1], ai: [6, 5], net: [2, 7], cloud: [3, 2], sec: [7, 2], ux: [0, 4], iot: [2, 6] }
  students.forEach((s, i) => {
    let set: number[]
    if (i === 0) set = [0, 1, 3, 4, 6]
    else { set = [...personaCourse[s.persona!], Math.floor(r() * 8), Math.floor(r() * 8)]; set = Array.from(new Set(set)) }
    set.forEach(ci => courses[ci].studentIds.push(s.id))
  })

  // ---- assignments
  type AD = [string, number, string, number, string, number, 'individual' | 'team', Assignment['methods'], string[], Assignment['status']]
  const AS: AD[] = [
    ['เว็บ Portfolio แบบ Static', 0, 'สร้างเว็บ Portfolio ด้วย HTML/CSS/JS และ Deploy ผ่าน CampusCloud', -48, 'project', 20, 'individual', ['deployment', 'github'], ['html', 'css', 'js'], 'published'],
    ['Hotel Booking Frontend (React)', 0, 'พัฒนาหน้าเว็บจองโรงแรมด้วย React', -20, 'project', 30, 'individual', ['deployment', 'github', 'website'], ['react', 'js', 'ts'], 'published'],
    ['ตรวจสอบ Web Accessibility', 0, 'ตรวจ WCAG เบื้องต้นและสรุปรายงาน', -5, 'report', 10, 'individual', ['file', 'text'], ['html', 'css'], 'published'],
    ['ออกแบบ ER Diagram และ Schema', 1, 'ออกแบบฐานข้อมูลระบบยืมคืนหนังสือ', -40, 'report', 20, 'individual', ['file'], ['dbdesign', 'sql'], 'published'],
    ['SQL Query Challenge', 1, 'ตอบโจทย์ SQL 15 ข้อ', -14, 'quiz', 15, 'individual', ['file', 'text'], ['sql', 'mysql'], 'published'],
    ['ออกแบบเครือข่ายอาคารเรียน', 2, 'ออกแบบ VLAN และ Subnet ด้วย Packet Tracer', -30, 'project', 25, 'individual', ['file'], ['cisco', 'netfund'], 'published'],
    ['รายงานแก้ปัญหาเครือข่าย', 2, 'วิเคราะห์สาเหตุและแนวทางแก้ปัญหาจากเหตุการณ์สมมติ', 7, 'report', 15, 'individual', ['file', 'text'], ['netfund', 'linux'], 'published'],
    ['Deploy เว็บ Static ด้วย CI/CD', 3, 'เชื่อม GitHub เข้า CampusCloud และตั้ง Auto-deploy', -3, 'project', 20, 'individual', ['deployment', 'github'], ['cicd', 'git', 'docker'], 'published'],
    ['Dockerize แอปพลิเคชัน', 3, 'เขียน Dockerfile และอธิบายขั้นตอน', 10, 'project', 20, 'individual', ['github', 'file'], ['docker', 'linux'], 'published'],
    ['Requirement และ User Stories', 4, 'วิเคราะห์ความต้องการระบบกิจกรรมคณะ', -35, 'report', 15, 'individual', ['file', 'text'], ['ba', 'agile', 'techwrite'], 'published'],
    ['โครงงานทีม: ระบบกิจกรรมคณะ', 4, 'พัฒนาระบบแบบทีม 3–4 คน ใช้ Git และ Agile', 12, 'project', 40, 'team', ['deployment', 'github', 'website'], ['agile', 'git', 'js', 'react'], 'published'],
    ['รายงาน Code Review', 4, 'ทบทวนโค้ดของเพื่อนในทีมและเขียนรายงาน', -9, 'report', 10, 'individual', ['file', 'text'], ['git', 'techwrite'], 'published'],
    ['Exploratory Data Analysis', 5, 'วิเคราะห์ชุดข้อมูลสาธารณะที่เลือกเอง', -25, 'project', 25, 'individual', ['github', 'file'], ['python', 'pandas', 'stats'], 'published'],
    ['แดชบอร์ดข้อมูล', 5, 'สร้างแดชบอร์ดอย่างน้อย 4 กราฟ', 14, 'project', 25, 'individual', ['deployment', 'website', 'file'], ['dataviz', 'powerbi'], 'published'],
    ['ML Classification Mini Project', 6, 'สร้างโมเดลจำแนกข้อมูลและประเมินผล', -2, 'project', 30, 'individual', ['github', 'file'], ['ml', 'python', 'pandas'], 'published'],
    ['NLP Sentiment Demo', 6, 'สาธิตการวิเคราะห์ความรู้สึกข้อความภาษาไทย', 5, 'project', 20, 'individual', ['github', 'website'], ['nlp', 'python'], 'published'],
    ['รายงานแล็บ OWASP Top 10', 7, 'ทดสอบช่องโหว่ในแล็บที่จัดเตรียมไว้เท่านั้น', -18, 'report', 20, 'individual', ['file'], ['owasp', 'secfund'], 'published'],
    ['Security Hardening Checklist', 7, 'จัดทำเช็คลิสต์ Hardening เซิร์ฟเวอร์', -33, 'report', 10, 'individual', ['file', 'text'], ['secfund', 'linux'], 'closed'],
    ['โปรเจกต์รวม: เว็บแอปเชิงโต้ตอบ', 0, 'พัฒนาเว็บแอปที่มีฟีเจอร์ครบ ทำเป็นทีม', 25, 'project', 50, 'team', ['deployment', 'github', 'website'], ['react', 'js', 'restapi', 'git'], 'published'],
    ['รายงานสถาปัตยกรรมและต้นทุนคลาวด์', 3, 'ออกแบบสถาปัตยกรรมบนคลาวด์และประเมินค่าใช้จ่าย', 20, 'report', 15, 'individual', ['file', 'text'], ['aws', 'nginx'], 'draft'],
  ]
  const assignments: Assignment[] = AS.map((a, i) => ({
    id: `as${i + 1}`, courseId: `co${a[1] + 1}`, title: a[0], desc: a[2], instructions: `${a[2]}\n\nส่งผ่านช่องทางที่กำหนดภายในกำหนดส่ง`, start: D(a[3] - 14), due: D(a[3]), max: a[5], type: a[4], mode: a[6], methods: a[7],
    fileTypes: ['pdf', 'png', 'zip', 'txt', 'md'], skillCats: [], skillIds: a[8], criteria: [{ name: 'ความถูกต้อง/ครบถ้วน', weight: 50 }, { name: 'คุณภาพงาน', weight: 30 }, { name: 'การนำเสนอ/เอกสาร', weight: 20 }],
    status: a[9], allowLate: i % 3 === 0, visibility: 'course',
  }))

  // ---- submissions
  const submissions: Submission[] = []
  const s01Plan: Record<string, SubStatus> = { as1: 'graded', as2: 'graded', as3: 'not_submitted', as4: 'graded', as5: 'returned', as8: 'submitted', as9: 'draft', as10: 'graded', as11: 'not_submitted', as15: 'submitted', as12: 'graded', as7: 'not_submitted' }
  const feedbackBank = ['งานครบถ้วน โครงสร้างชัดเจน ควรเพิ่มการจัดการ Error', 'ทำได้ดี UI สวยงาม แนะนำให้เพิ่มคำอธิบายใน README', 'ผลงานอยู่ในเกณฑ์ดี ควรปรับปรุงเอกสารประกอบ', 'วิเคราะห์ได้ถูกต้อง ลองเปรียบเทียบทางเลือกเพิ่มเติม']
  assignments.forEach(a => {
    if (a.status === 'draft') return
    const course = courses.find(c => c.id === a.courseId)!
    course.studentIds.forEach(sid => {
      const isS01 = sid === 's01'
      let st: SubStatus
      if (isS01) st = s01Plan[a.id] ?? 'not_submitted'
      else {
        const x = r(); const past = +new Date(a.due) < now
        st = past ? (x < 0.62 ? 'graded' : x < 0.72 ? 'returned' : x < 0.88 ? 'submitted' : x < 0.93 ? 'late' : 'not_submitted') : (x < 0.3 ? 'submitted' : x < 0.4 ? 'draft' : 'not_submitted')
      }
      if (st === 'not_submitted') return
      const dep = depsPre.find(d => d.studentId === sid)
      const s: Submission = {
        id: `sub-${a.id}-${sid}`, assignmentId: a.id, studentId: sid, status: st, notes: st === 'draft' ? 'ร่างยังไม่เสร็จ' : 'ส่งงานตามกำหนด',
        githubUrl: a.methods.includes('github') ? `https://github.com/demo-${sid}/${a.id}-work` : '', deploymentId: a.methods.includes('deployment') && dep ? dep.id : '', externalUrl: '', text: a.methods.includes('text') ? 'สรุปผลการทำงานโดยย่อ (ข้อมูลสาธิต)' : '',
        files: a.methods.includes('file') ? [{ name: `${a.id}-report.pdf`, size: 180000 + Math.floor(r() * 400000), type: 'application/pdf' }] : [], role: a.mode === 'team' ? 'Frontend' : 'ผู้พัฒนาหลัก', team: [], version: 1,
        submittedAt: st === 'draft' ? undefined : D(+new Date(a.due) < now ? new Date(a.due).getTime() / 86400000 - now / 86400000 - r() * 2 : -1), late: st === 'late',
      }
      if (st === 'graded' || st === 'returned') {
        const f = 0.6 + r() * 0.38
        s.score = Math.round(a.max * f); s.feedback = feedbackBank[Math.floor(r() * feedbackBank.length)]; s.gradedAt = D(-Math.floor(r() * 10 + 1))
        s.criteriaScores = Object.fromEntries(a.criteria.map(c => [c.name, Math.round((c.weight * a.max / 100) * f)]))
        if (st === 'returned') { s.score = undefined; s.feedback = 'กรุณาแก้ไข: เพิ่มรายละเอียดบทบาทของคุณและส่งอีกครั้ง' }
        if (st === 'graded' && r() < 0.5) s.skillChecks = a.skillIds.slice(0, 1).map(k => ({ skillId: k, verified: true }))
      }
      if (st === 'graded' && isS01 && a.id === 'as1') s.skillChecks = [{ skillId: 'html', verified: true }, { skillId: 'css', verified: true }]
      if (st === 'graded' && isS01 && a.id === 'as2') s.skillChecks = [{ skillId: 'react', verified: true }]
      submissions.push(s)
    })
  })

  // ---- deployments (generated before submissions need them: see depsPre)
  const deployments = depsPre

  // ---- projects
  const projects: Project[] = []
  const counts: number[] = students.map((_, i) => (i === 0 ? 5 : i < 10 ? 2 : i < 27 ? 1 : 0))
  let guard = 0
  while (counts.reduce((a, b) => a + b, 0) < 40 && guard++ < 50) { const ix = 10 + (guard % 17); counts[ix] = counts[ix] + 1 }
  const vis = (k: number): Visibility => (['private', 'instructor', 'department', 'public', 'companies'] as Visibility[])[k % 5]
  students.forEach((s, si) => {
    const P = PERSONAS[s.persona!]
    for (let k = 0; k < counts[si]; k++) {
      const tpl = P.projects[k % 3]
      const sources: SourceKind[] = ['deployment', 'assignment', 'github', 'external', 'manual', 'competition', 'internship']
      const src: SourceKind = si === 0 ? (['deployment', 'assignment', 'external', 'github', 'competition'] as SourceKind[])[k] : sources[(si + k) % 4]
      const yr = CURRENT_YEAR - (k % 2)
      const dep = src === 'deployment' ? deployments.find(d => d.studentId === s.id && !d.projectId) : undefined
      const p: Project = {
        id: `p${String(projects.length + 1).padStart(2, '0')}`, studentId: s.id, title: si === 0 && k === 0 ? 'ระบบจองโรงแรมออนไลน์ (Hotel Booking)' : tpl.t + (k >= 3 ? ` v${k}` : ''), desc: tpl.d,
        categories: [P.cats[0], ...(k % 2 ? P.cats.slice(1, 2) : [])], year: yr, semester: (k % 2) + 1, courseId: undefined, start: D(-200 + k * 20), end: D(-120 + k * 20), status: 'completed', type: src === 'competition' ? 'team' : 'individual',
        github: `https://github.com/demo-${s.id}/${tpl.repo}`, website: src === 'external' ? `https://${tpl.repo}.example-hosting.test` : '', deploymentId: dep?.id, hue: (si * 29 + k * 61) % 360,
        files: [], video: '', tech: tpl.tech, skillIds: tpl.sk, confirmedSkillIds: tpl.sk, role: 'ผู้พัฒนาหลัก', contribution: `รับผิดชอบการพัฒนาส่วนหลักของ ${tpl.t} และเขียนเอกสาร`, team: [], award: si === 0 && k === 4 ? 'รางวัลชมเชย การแข่งขัน Hackathon คณะ (ตัวอย่าง)' : '',
        visibility: si === 0 ? (['public', 'companies', 'department', 'instructor', 'private'] as Visibility[])[k] : vis(si + k), source: src, showcase: si === 0 ? k < 2 : (si + k) % 4 === 0, archived: false, createdAt: D(-100 + k * 10),
        evidenceNotes: [],
      }
      if (src === 'assignment') { const course = courses.find(c => c.studentIds.includes(s.id))!; p.courseId = course.id; const sub = submissions.find(x => x.studentId === s.id && x.status === 'graded'); if (sub) { p.assignmentId = sub.assignmentId; p.submissionId = sub.id } }
      if (dep) dep.projectId = p.id
      projects.push(p)
    }
  })
  // s01 specific: project 1 linked to deployment; assignment project linked
  const s01p = projects.filter(p => p.studentId === 's01')
  if (s01p[0]) { const d = deployments.find(x => x.id === 'dp01'); if (d) { s01p[0].deploymentId = d.id; s01p[0].source = 'deployment'; d.projectId = s01p[0].id } }
  if (s01p[1]) { const sub = submissions.find(x => x.id === 'sub-as1-s01'); s01p[1].assignmentId = 'as1'; s01p[1].submissionId = sub?.id; s01p[1].courseId = 'co1'; s01p[1].title = 'เว็บ Portfolio ส่วนตัว (งานวิชา Web Programming)' }
  if (s01p[2]) { s01p[2].title = 'เว็บ Portfolio จากเว็บภายนอก (Netlify)'; s01p[2].desc = 'เว็บที่เคยทำไว้และโฮสต์ที่อื่น นำมาเพิ่มเป็นผลงานโดยไม่ต้อง Deploy ใหม่'; s01p[2].tech = ['HTML', 'CSS', 'JavaScript']; s01p[2].skillIds = ['html', 'css', 'js']; s01p[2].confirmedSkillIds = ['html', 'css', 'js'] }
  if (s01p[3]) { s01p[3].title = 'Campus Event Website (GitHub)'; s01p[3].tech = ['Vue', 'JavaScript', 'CSS']; s01p[3].skillIds = ['vue', 'js', 'css']; s01p[3].confirmedSkillIds = ['vue', 'js'] }
  if (s01p[4]) { s01p[4].title = 'Hackathon: แอปแนะนำเส้นทางปั่นจักรยานในมหาวิทยาลัย'; s01p[4].type = 'team'; s01p[4].team = ['s02', 's03']; s01p[4].tech = ['React', 'TypeScript', 'Figma']; s01p[4].skillIds = ['react', 'ts', 'figma']; s01p[4].confirmedSkillIds = ['react', 'ts']; s01p[4].source = 'competition' }

  // ---- student skills
  const studentSkills: StudentSkill[] = []
  const ssKey = new Map<string, StudentSkill>()
  const addEv = (sid: string, skillId: string, ev: Omit<Evidence, 'id'>) => {
    const k = sid + skillId
    let ss = ssKey.get(k)
    if (!ss) { ss = { id: `ss-${sid}-${skillId}`, studentId: sid, skillId, evidences: [], addedAt: D(-Math.floor(r() * 120 + 5)), contribution: '' }; ssKey.set(k, ss); studentSkills.push(ss) }
    ss.evidences.push({ ...ev, id: `ev-${ss.id}-${ss.evidences.length}` })
  }
  projects.forEach(p => p.confirmedSkillIds.forEach(k => {
    addEv(p.studentId, k, { type: 'project', projectId: p.id, note: `ใช้ใน "${p.title}"`, date: p.createdAt, confirmed: true })
    const ss = ssKey.get(p.studentId + k)!; if (!ss.contribution) ss.contribution = p.contribution
  }))
  submissions.forEach(s => s.skillChecks?.forEach(c => {
    const a = assignments.find(x => x.id === s.assignmentId)!; const course = courses.find(x => x.id === a.courseId)!
    addEv(s.studentId, c.skillId, { type: 'verified', note: `ยืนยันจากงาน "${a.title}"`, by: course.instructorId, date: s.gradedAt ?? D(-5), confirmed: true })
  }))
  students.forEach((s, si) => {
    const P = PERSONAS[s.persona!]
    P.skills.slice(0, 3 + (si % 3)).forEach((k, j) => { if (!ssKey.has(s.id + k) || j === 0) addEv(s.id, k, { type: 'self', note: 'ระบุโดยนักศึกษา', date: D(-150), confirmed: true }) })
    if (si % 4 === 1) addEv(s.id, 'comm', { type: 'certificate', note: 'ใบรับรองอบรมสื่อสาร (ตัวอย่าง)', date: D(-90), confirmed: true })
    if (si % 5 === 2) P.skills.slice(0, 1).forEach(k => addEv(s.id, k, { type: 'assessment', note: 'ประเมินจากอาจารย์ในรายวิชา', by: 'i01', date: D(-30), confirmed: true }))
  })
  // s01 curated extras
  ;['figma', 'docker', 'nginx', 'python'].forEach(k => { if (!ssKey.has('s01' + k)) addEv('s01', k, { type: 'self', note: 'ระบุโดยนักศึกษา — ยังไม่มีหลักฐานโครงงาน', date: D(-40), confirmed: true }) })
  addEv('s01', 'git', { type: 'project', projectId: 'p01', note: 'ใช้ Git ตลอดโครงงาน', date: D(-90), confirmed: true })

  const verifyRequests: VerifyRequest[] = [
    { id: 'vr1', studentId: 's01', skillId: 'ts', projectId: 'p01', status: 'pending', date: D(-2), instructorId: 'i01', note: 'ขอตรวจสอบ TypeScript จากระบบจองโรงแรม' },
    { id: 'vr2', studentId: 's02', skillId: 'node', projectId: 'p06', status: 'pending', date: D(-1), instructorId: 'i01' },
    { id: 'vr3', studentId: 's05', skillId: 'sql', status: 'pending', date: D(-3), instructorId: 'i02' },
    { id: 'vr4', studentId: 's03', skillId: 'python', status: 'pending', date: D(-1), instructorId: 'i05' },
  ]

  // ---- historical internships
  const hist: HistIntern[] = []
  const HP: [string, string[], string[]][] = [
    ['c01', ['Frontend Developer Intern', 'Cloud Support Intern', 'DevOps Intern'], ['React', 'Docker', 'AWS']], ['c02', ['Data Analyst Intern', 'BI Developer Intern'], ['Power BI', 'SQL', 'Python']],
    ['c03', ['Full-Stack Developer Intern', 'Mobile Developer Intern'], ['Node.js', 'React', 'Flutter']], ['c04', ['SOC Analyst Intern', 'Security Tester Intern'], ['ELK', 'Linux', 'OWASP']],
    ['c05', ['IoT Engineer Intern', 'Embedded Intern'], ['Arduino', 'MQTT']], ['c06', ['UX/UI Designer Intern'], ['Figma']], ['c07', ['Business Analyst Intern', 'Backend Developer Intern', 'IT Support Intern'], ['MySQL', 'Node.js', 'Linux']],
  ]
  for (let i = 0; i < 40; i++) {
    const [cid, roles, techs] = HP[i % HP.length]
    const yr = 2564 + (i % 5)
    const incomplete = i % 7 === 3
    hist.push({
      id: `h${String(i + 1).padStart(2, '0')}`, who: `ANON-${yr}-${String((i * 7) % 90 + 10).padStart(3, '0')}`, year: yr, companyId: cid, position: roles[i % roles.length], division: incomplete ? '' : pick(['ฝ่ายเทคโนโลยี', 'ฝ่ายผลิตภัณฑ์', 'ฝ่ายปฏิบัติการ']),
      period: incomplete ? '' : `${yr} · 16 สัปดาห์`, supervisor: incomplete ? '' : pick(['อ.วิชัย', 'อ.สุนิสา', 'อ.มนัสวี']),
      responsibilities: incomplete ? '' : `ช่วยพัฒนา/ดูแลงานด้าน ${roles[i % roles.length]} และจัดทำเอกสาร`, techs: incomplete ? [] : techs.slice(0, 1 + (i % techs.length)), report: incomplete ? '' : `รายงานฝึกงาน #${i + 1} (สาธิต)`, source: i % 3 ? 'รายงานฝึกงานย้อนหลัง (สาธิต)' : 'บันทึกประสานงานสหกิจ (สาธิต)', notes: incomplete ? 'ข้อมูลไม่ครบ — ไม่เติมค่าที่ไม่ทราบ' : '',
    })
  }

  // ---- opportunities
  const O: [string, string, 'internship' | 'job', string, string, string[], string[], 'published' | 'draft' | 'archived', Opportunity['source'], number][] = [
    ['c01', 'Frontend Developer Intern', 'internship', 'hybrid', 'ฝึกงานพัฒนา UI ด้วย React และ TypeScript ร่วมกับทีมผลิตภัณฑ์', ['react', 'js', 'html', 'css'], ['ts', 'tailwind', 'git'], 'published', 'partner', 30],
    ['c01', 'Cloud & DevOps Intern', 'internship', 'onsite', 'ช่วยดูแล Pipeline และเรียนรู้การ Deploy บนคลาวด์', ['linux', 'docker', 'git'], ['cicd', 'aws', 'nginx'], 'published', 'partner', 40],
    ['c01', 'Junior Full-Stack Developer', 'job', 'hybrid', 'ตำแหน่งงานประจำสำหรับบัณฑิตจบใหม่ (สาธิต)', ['js', 'react', 'node', 'sql'], ['ts', 'docker'], 'draft', 'partner', 60],
    ['c02', 'Data Analyst Intern', 'internship', 'hybrid', 'วิเคราะห์ข้อมูลธุรกิจและสร้างแดชบอร์ด', ['sql', 'excel', 'dataviz'], ['powerbi', 'python', 'pandas'], 'published', 'partner', 25],
    ['c02', 'BI Developer Intern', 'internship', 'onsite', 'พัฒนารายงาน BI และท่อข้อมูล', ['sql', 'powerbi'], ['python', 'etl'], 'published', 'partner', 35],
    ['c03', 'Mobile Developer Intern', 'internship', 'onsite', 'พัฒนาแอป Flutter', ['flutter', 'restapi', 'git'], ['js', 'figma'], 'published', 'demo', 28],
    ['c04', 'SOC Analyst Intern', 'internship', 'onsite', 'เฝ้าระวัง Log และเรียนรู้การตอบสนองเหตุการณ์', ['secfund', 'siem', 'linux'], ['owasp', 'netfund'], 'published', 'demo', 45],
    ['c05', 'IoT Engineer Intern', 'internship', 'onsite', 'พัฒนาโหนดเซนเซอร์และเชื่อมต่อ MQTT', ['arduino', 'mqtt', 'embedded'], ['rpi', 'python'], 'published', 'demo', 33],
    ['c06', 'UX/UI Designer Intern', 'internship', 'hybrid', 'ออกแบบ UI และทดสอบการใช้งาน', ['figma', 'uidesign', 'uxresearch'], ['proto', 'html'], 'published', 'demo', 50],
    ['c07', 'Business Analyst Intern', 'internship', 'hybrid', 'เก็บ Requirement และเขียน User Story', ['ba', 'comm', 'techwrite'], ['sql', 'agile'], 'published', 'partner', 38],
    ['c07', 'IT Support Intern', 'internship', 'onsite', 'ดูแลระบบและให้บริการผู้ใช้ภายในองค์กร', ['netfund', 'linux', 'problem'], ['comm'], 'published', 'partner', 22],
    ['c07', 'Backend Developer (Junior)', 'job', 'hybrid', 'พัฒนา API ระบบขนส่ง', ['node', 'sql', 'restapi'], ['docker', 'postgres'], 'archived', 'partner', -5],
    ['c08', 'AI Engineer Intern', 'internship', 'remote', 'ทดลองโมเดลภาษา/วิชัน (ข้อมูลสืบค้นสาธิต)', ['python', 'ml', 'dl'], ['nlp', 'tfpt', 'cv'], 'published', 'researched', 55],
    ['c08', 'ML Engineer (Entry)', 'job', 'hybrid', 'ตำแหน่งงานประจำระดับเริ่มต้น (สาธิต)', ['python', 'ml', 'pandas'], ['docker', 'stats'], 'published', 'researched', 48],
    ['c03', 'Full-Stack Developer Intern', 'internship', 'onsite', 'พัฒนาเว็บแอปด้วย Node.js และ React', ['js', 'node', 'react'], ['postgres', 'git'], 'published', 'demo', 27],
  ]
  const opps: Opportunity[] = O.map((o, i) => ({
    id: `op${String(i + 1).padStart(2, '0')}`, companyId: o[0], title: o[1], kind: o[2], employment: o[2] === 'job' ? 'Full-time' : 'Internship', location: cById(o[0]).location, arrangement: o[3] as Opportunity['arrangement'], desc: o[4], required: o[5], preferred: o[6],
    academic: o[2] === 'internship' ? 'นักศึกษาชั้นปีที่ 3–4' : 'จบการศึกษาด้านไอทีหรือใกล้เคียง', deadline: D(o[9]), url: `${cById(o[0]).website}/careers/${i + 1}`, status: o[7], source: o[8], created: D(-20 - i),
  }))

  // ---- research seed
  const research: ResearchResult[] = []
  const RS: [ResearchResult['kind'], string, string, string, string[], string, ResearchResult['status'], string[]][] = [
    ['career', 'Platform Engineer', 'Infrastructure & Cloud', 'สร้างแพลตฟอร์มภายในให้ทีมพัฒนา Deploy ได้เอง', ['Linux Administration', 'Docker', 'Kubernetes', 'Infrastructure as Code', 'CI/CD'], 'Job description trends (สาธิต)', 'pending', []],
    ['career', 'LLM Application Developer', 'Data & AI', 'พัฒนาแอปที่ใช้โมเดลภาษาผ่าน API', ['Python', 'Prompt Engineering', 'REST API Design', 'Natural Language Processing'], 'Industry blog (สาธิต)', 'pending', []],
    ['technology', 'Prompt Engineering', 'AI & Machine Learning', 'ทักษะออกแบบ Prompt ที่นายจ้างเริ่มระบุในประกาศงาน', ['Prompt Engineering'], 'Skill trend report (สาธิต)', 'approved', ['skill']],
    ['technology', 'Terraform', 'Cloud & DevOps', 'เครื่องมือ IaC ที่พบบ่อยในตำแหน่ง Cloud/DevOps', ['Infrastructure as Code'], 'Job board sample (สาธิต)', 'pending', []],
    ['company', 'GreenGrid Energy Software (สมมติ)', 'Energy & Utilities', 'บริษัทสมมติพัฒนาซอฟต์แวร์จัดการพลังงาน สนใจนักศึกษาสาย Data/IoT', ['Python', 'MQTT', 'SQL'], 'Company page (สาธิต)', 'approved', ['company']],
    ['company', 'CityPay Fintech (สมมติ)', 'FinTech', 'บริษัทสมมติด้านระบบชำระเงิน', ['Node.js', 'PostgreSQL'], 'Company page (สาธิต)', 'rejected', []],
    ['internship', 'Cloud Support Intern — ฤดูร้อน (ตัวอย่าง)', 'Cloud & Infrastructure', 'ประกาศฝึกงานสมมติที่ยังไม่ผ่านการตรวจสอบ', ['Linux Administration', 'AWS'], 'Careers page (สาธิต)', 'pending', []],
    ['jd', 'Data Analyst JD Collection (สมมติ)', 'Data & AI', 'รวบรวมคำอธิบายงาน Data Analyst เพื่อปรับ Skill requirement', ['SQL', 'Excel', 'Power BI'], 'JD sample (สาธิต)', 'revision', []],
    ['skillreq', 'Cybersecurity Analyst — ทักษะที่เพิ่มขึ้น', 'Security', 'พบการระบุ Cloud security เพิ่มขึ้นในตำแหน่ง Analyst', ['Security Fundamentals', 'AWS', 'Log Monitoring & SIEM'], 'Skill requirement study (สาธิต)', 'pending', []],
    ['career', 'Technical Product Support Engineer', 'Infrastructure & Cloud', 'ผสาน Support และทักษะเทคนิคเชิงลึก', ['Linux Administration', 'Communication', 'Problem Solving'], 'Job description trends (สาธิต)', 'rejected', []],
    ['technology', 'Rust (สำหรับระบบฝังตัว)', 'IoT', 'ภาษาที่เริ่มพบในงาน Embedded บางตำแหน่ง', ['Embedded C'], 'Tech radar (สาธิต)', 'pending', []],
    ['internship', 'Data Intern — โครงการร่วมสมมติ', 'Data & AI', 'โอกาสฝึกงานสมมติด้านข้อมูล', ['SQL', 'Python'], 'Partner outreach (สาธิต)', 'approved', []],
  ]
  RS.forEach((x, i) => research.push({ id: `rr${String(i + 1).padStart(2, '0')}`, requestId: 'rq0', kind: x[0], title: x[1], category: x[2], summary: x[3], skills: x[4], url: `https://example.org/demo-source/${i + 1}`, sourceType: x[5], date: D(-30 + i), status: x[6], added: x[7] }))

  // ---- notifications
  const N: [string, string, string, string, string, string][] = [
    ['s01', 'deploy', 'Deployment สำเร็จ', 'hotel-booking-frontend พร้อมใช้งานในโหมดสาธิต', '/app/deployments/dp01', '-1'],
    ['s01', 'assignment', 'ประกาศงานใหม่', 'อ.วิชัยประกาศงาน "โปรเจกต์รวม: เว็บแอปเชิงโต้ตอบ"', '/app/assignments', '-1'],
    ['s01', 'grade', 'ได้รับคะแนนแล้ว', 'งาน "Requirement และ User Stories" ตรวจแล้ว', '/app/assignments', '-3'],
    ['s01', 'deploy', 'Deployment ล้มเหลว', 'weather-dashboard build ล้มเหลว — ดูบันทึก Log', '/app/deployments/dp03', '-4'],
    ['s01', 'verify', 'ยืนยันทักษะแล้ว', 'อาจารย์ยืนยันทักษะ React จากงาน Hotel Booking', '/app/skills', '-6'],
    ['s01', 'portfolio', 'อัปเดต Portfolio', 'โปรเจกต์ "เว็บ Portfolio" ถูกเพิ่มใน Showcase', '/app/portfolio', '-8'],
    ['s01', 'quota', 'โควตาใกล้เต็ม', 'ใช้พื้นที่เก็บข้อมูล 1.8 GB จาก 5 GB (ข้อมูลสาธิต)', '/app/deployments', '-9'],
    ['s01', 'career', 'อาชีพแนะนำอัปเดต', 'Frontend Developer เป็นสายงานที่เข้ากับโปรไฟล์ของคุณมากที่สุด', '/app/career', '-10'],
    ['s01', 'assignment', 'ใกล้กำหนดส่ง', 'โครงงานทีม: ระบบกิจกรรมคณะ ครบกำหนดใน 12 วัน', '/app/assignments', '-1'],
    ['s01', 'grade', 'ต้องแก้ไขงาน', 'งาน SQL Query Challenge ถูกส่งคืนเพื่อแก้ไข', '/app/assignments', '-5'],
    ['i01', 'submission', 'มีงานส่งใหม่', 'นักศึกษาส่งงาน "Deploy เว็บ Static ด้วย CI/CD"', '/app/assessment', '-1'],
    ['i01', 'verify', 'คำขอยืนยันทักษะ', 'นภัสสร ขอให้ตรวจสอบ TypeScript', '/app/assessment', '-2'],
    ['i01', 'import', 'นำเข้าข้อมูลสำเร็จ', 'นำเข้าคะแนนจาก Teams 28 รายการ', '/app/import', '-12'],
    ['i01', 'submission', 'มีงานส่งใหม่', 'ส่งงาน ML Classification Mini Project', '/app/assessment', '-1'],
    ['i02', 'verify', 'คำขอยืนยันทักษะ', 'ขอตรวจสอบทักษะ SQL', '/app/assessment', '-3'],
    ['a01', 'research', 'ผลวิจัยรอตรวจสอบ', 'มีผลลัพธ์ 8 รายการรอการอนุมัติ', '/app/research', '-1'],
    ['a01', 'quota', 'คิวสร้างเริ่มหนาแน่น', 'Build queue มี 3 งานรอ (จำลอง)', '/app/infra', '-2'],
    ['a01', 'security', 'เหตุการณ์ความปลอดภัยจำลอง', 'พบการเข้าสู่ระบบล้มเหลวหลายครั้ง (จำลอง)', '/app/system', '-3'],
    ['a01', 'import', 'นำเข้าข้อมูลใหม่', 'Teams import ถูกยืนยันโดย อ.วิชัย', '/app/data', '-4'],
    ['c01', 'contact', 'คำขอติดต่อ', 'ตัวอย่าง: ระบบยังไม่ได้ส่งคำขอถึงใคร', '/app/talent', '-5'],
    ['c01', 'verify', 'บริษัทได้รับการยืนยัน', 'สถานะบริษัท: Verified (จำลอง)', '/app', '-20'],
    ['c01', 'opp', 'ประกาศตำแหน่งสำเร็จ', 'Frontend Developer Intern เผยแพร่แล้ว', '/app', '-15'],
    ['c01', 'contact', 'นักศึกษาตอบรับคำขอ', 'ปกรณ์ มั่นคง ตอบรับคำขอติดต่อ', '/app/talent', '-2'],
    ['s02', 'deploy', 'Deployment สำเร็จ', 'campus-event-website พร้อมใช้งาน', '/app/deployments', '-2'],
    ['s02', 'assignment', 'ประกาศงานใหม่', 'งานใหม่ในรายวิชา ITD201', '/app/assignments', '-1'],
    ['s03', 'contact', 'คำขอติดต่อจากบริษัท', 'NimbusTech Solutions ต้องการติดต่อ', '/app/notifications', '-1'],
    ['s03', 'grade', 'ได้รับคะแนนแล้ว', 'งานของคุณตรวจแล้ว', '/app/assignments', '-4'],
    ['s04', 'portfolio', 'อัปเดต Portfolio', 'เพิ่มโปรเจกต์ใหม่ใน Portfolio', '/app/portfolio', '-6'],
    ['s05', 'verify', 'ยืนยันทักษะแล้ว', 'ทักษะ SQL ได้รับการยืนยัน', '/app/skills', '-8'],
    ['s06', 'quota', 'โควตาใกล้เต็ม', 'พื้นที่เก็บข้อมูล 80%', '/app/deployments', '-7'],
    ['s07', 'career', 'อาชีพแนะนำอัปเดต', 'มีสายงานใหม่แนะนำ', '/app/career', '-9'],
  ]
  const notifications: Notification[] = N.map((n, i) => ({ id: `n${String(i + 1).padStart(2, '0')}`, userId: n[0], type: n[1], title: n[2], body: n[3], link: n[4], date: D(+n[5] + 0), read: i % 4 === 3 }))

  const db: DB = {
    v: 1,
    session: { role: null, userId: '', lang: 'th', theme: 'light', collapsed: false, remember: false },
    depts, users, companies, courses, assignments, submissions, deployments, projects, skillCats: SKILL_CATS, skills: SKILLS, studentSkills, verifyRequests,
    careers: CAREERS.map(c => ({ ...c, updated: D(-20) })), hist, opps, research, researchReqs: [{ id: 'rq0', topic: 'ชุดข้อมูลสาธิตเริ่มต้น', type: 'หลายประเภท', industry: 'ไอที', location: 'ประเทศไทย', category: '—', keywords: '', sourceType: 'Demonstration library', max: 12, date: D(-30), count: 12 }],
    notifications, contacts: [
      { id: 'cr1', companyId: 'c01', studentId: 's10', message: 'สนใจผลงานของคุณ อยากชวนมาพูดคุยเรื่องฝึกงาน (ตัวอย่าง)', position: 'Frontend Developer Intern', status: 'accepted', date: D(-6), shareContact: true },
    ],
    saved: { candidates: [{ companyId: 'c01', studentId: 's10' }], opps: [{ studentId: 's01', oppId: 'op01' }], companies: [] },
    imports: [{ id: 'imp1', type: 'Assignment records', filename: 'teams_grades_ITD201.csv', date: D(-12), by: 'i01', total: 30, valid: 28, dup: 1, missing: 1, unmatched: 0, imported: 28 }],
    audit: [
      { id: 'au1', date: D(-1), actor: 'a01', action: 'อนุมัติผลวิจัย "Prompt Engineering" เข้า Skill Catalog' },
      { id: 'au2', date: D(-3), actor: 'a01', action: 'ปรับโควตา: Maximum active deployments = 3' },
      { id: 'au3', date: D(-6), actor: 'a02', action: 'เพิ่มโดเมนสำรอง (จำลอง) ใน Reserved subdomains' },
    ],
    quota: { maxProjects: 10, maxActive: 3, maxStorageMB: 5120, buildMinutes: 10, concurrentBuilds: 4, expiryDays: 365, exceptions: [{ id: 'qx1', scope: 'ITD302 โครงงานทีม', note: 'เพิ่มโควตา Capstone (สาธิต)', projects: 15 }] },
    infra: [
      ['Virtual machines', 'เครื่องเสมือนสำหรับ Build/Host'], ['Docker', 'Container runtime'], ['Git', 'Git server / การเชื่อมต่อ GitHub'], ['Storage/NAS', 'พื้นที่จัดเก็บอาร์ทิแฟกต์'], ['DNS management', 'จัดการ DNS และ Wildcard'],
      ['Reverse proxy', 'Nginx/Traefik'], ['HTTPS', 'ใบรับรองและการต่ออายุ'], ['User provisioning', 'บัญชีผู้ใช้ SSO'], ['VPN', 'การเข้าถึงภายใน'], ['Security monitoring', 'เฝ้าระวังความปลอดภัย'], ['Backup and recovery', 'สำรองและกู้คืน'], ['Deployment API', 'API สำหรับ Deploy'],
    ].map(([k, th], i) => ({ key: k, th, status: (['unknown', 'available', 'integration', 'unknown', 'integration', 'unknown', 'integration', 'integration', 'unknown', 'unknown', 'unknown', 'na'] as const)[i], note: '' })),
    domain: { base: 'apps.it.example.edu', wildcard: '*.apps.it.example.edu', reserved: ['www', 'admin', 'api', 'mail', 'portal', 'static', 'status', 'login'], cert: 'simulated-valid' },
    dismissedInbox: [], reports: [], flags: { aiResearch: true, talent: true, teamsGraph: false, backendHosting: false }, sysSettings: { demoBanner: true, retentionMonths: 24, importDefaultVisibility: 'private', defaultQuotaProfile: 'student', maintenance: false },
    nowRef: new Date(now).toISOString(),
  }
  return db
}

// ---------- deployments built first (used by submissions) ----------
function makeDeps(): Deployment[] {
  const r = rng(777)
  const now = Date.now()
  const D = (n: number) => daysFrom(n, now)
  const rows: [string, string, string, string, string, string, Deployment['status'], number, string, 'private' | 'public', string][] = [
    ['dp01', 's01', 'hotel-booking-frontend', 'ระบบจองโรงแรมออนไลน์', 'react', 'hotel', 'ready', 620, 'Academic Project', 'public', ''],
    ['dp02', 's01', 'student-portfolio', 'เว็บ Portfolio ส่วนตัว', 'static', 'napatsorn', 'ready', 540, 'Personal Project', 'public', ''],
    ['dp03', 's01', 'weather-dashboard', 'แดชบอร์ดพยากรณ์อากาศ', 'react', 'weather', 'failed', 310, 'Academic Project', 'private', 'missing-script'],
    ['dp04', 's01', 'campus-event-website', 'เว็บกิจกรรมคณะ', 'vue', 'events', 'stopped', 330, 'Team Project', 'private', ''],
    ['dp05', 's01', 'react-learning-project', 'โปรเจกต์ฝึก React', 'react', 'react-lab', 'draft', 0, 'Personal Project', 'private', ''],
    ['dp06', 's02', 'campus-event-website', 'เว็บกิจกรรมคณะ (ทีม)', 'vue', 'campus-events', 'ready', 420, 'Team Project', 'public', ''],
    ['dp07', 's03', 'portfolio-ux', 'พอร์ตโฟลิโอ UX', 'static', 'ux-pim', 'ready', 210, 'Personal Project', 'public', ''],
    ['dp08', 's04', 'inventory-ui', 'หน้าจอจัดการสต็อก', 'react', 'inventory', 'ready', 380, 'Academic Project', 'private', ''],
    ['dp09', 's05', 'sales-report-web', 'รายงานยอดขาย', 'next', 'sales-report', 'ready', 450, 'Academic Project', 'public', ''],
    ['dp10', 's06', 'leaf-demo', 'เดโมจำแนกใบไม้', 'static', 'leaf-demo', 'building', 95, 'Capstone Project', 'private', ''],
    ['dp11', 's07', 'lan-visualizer', 'ภาพรวมเครือข่ายอาคาร', 'static', 'lan-view', 'ready', 120, 'Academic Project', 'private', ''],
    ['dp12', 's08', 'ci-cd-demo', 'เว็บสาธิต CI/CD', 'react', 'cicd-demo', 'ready', 260, 'Competition Project', 'public', ''],
    ['dp13', 's09', 'owasp-report-site', 'เว็บสรุปรายงานแล็บ', 'static', 'sec-report', 'archived', 140, 'Academic Project', 'private', ''],
    ['dp14', 's10', 'ux-clinic-proto', 'พรีวิวต้นแบบคลินิก', 'static', 'clinic-ux', 'ready', 180, 'Personal Project', 'public', ''],
    ['dp15', 's11', 'iot-dashboard', 'แดชบอร์ด IoT', 'react', 'iot-board', 'queued', 210, 'Capstone Project', 'private', ''],
  ]
  const FW: Record<string, string> = { static: 'HTML / CSS / JavaScript', react: 'React (Vite)', vue: 'Vue (Vite)', next: 'Next.js (Static Export)' }
  return rows.map((x, i) => {
    const fw = x[4]
    const mkv = (v: number, st: DepVersion['status'], ago: number, msg: string): DepVersion => ({ id: `${x[0]}-v${v}`, v, commit: hex(r), msg, date: D(-ago), status: st, duration: 25 + Math.floor(r() * 80) })
    const versions: DepVersion[] = x[6] === 'draft' ? [] : x[6] === 'failed' ? [mkv(2, 'failed', 4, 'Update build script'), mkv(1, 'ready', 20, 'Initial commit')] : [mkv(3, 'ready', 3 + i, 'Polish UI and fix responsive bugs'), mkv(2, 'ready', 15 + i, 'Add search and filters'), mkv(1, 'ready', 30 + i, 'Initial commit')]
    if (versions.length && x[6] !== 'failed') versions[0].current = true
    const base: Deployment = {
      id: x[0], studentId: x[1], name: x[2], desc: x[3], framework: FW[fw], repo: `demo-${x[1]}/${x[2]}`, branch: 'main', status: x[6], subdomain: x[5], lastDeployAt: D(-(3 + i)), storageMB: x[7], visibility: x[9],
      purpose: x[8], teamMode: x[8] === 'Team Project' ? 'team' : 'individual', rootDir: './', buildCmd: fw === 'static' ? '' : 'npm run build', outputDir: fw === 'static' ? './' : fw === 'next' ? 'out' : 'dist', installCmd: fw === 'static' ? '' : 'npm install',
      autoDeploy: true, env: [{ key: 'VITE_API_URL', value: 'https://api.example.test (ตัวอย่าง)' }], versions, logs: [], team: [], createdAt: D(-40 - i), hue: (i * 53) % 360, errorKind: x[10] || undefined,
    }
    base.logs = x[6] === 'draft' || x[6] === 'queued' || x[6] === 'building' ? [] : genLogs(base, x[6] !== 'failed', x[10] || undefined)
    return base
  })
}
