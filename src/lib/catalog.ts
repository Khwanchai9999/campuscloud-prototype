import type { Career, Skill, SkillCat } from './types'

export const PROJECT_CATEGORIES = [
  'Web Development', 'Backend & Database', 'Mobile Application', 'AI & Machine Learning', 'Data Analytics',
  'Network & Infrastructure', 'Cloud & DevOps', 'Cybersecurity', 'IoT & Hardware', 'UX/UI Design',
  'Research', 'Business & Management', 'Other',
]
export const CAREER_CATS = ['Software Development', 'Data & AI', 'Infrastructure & Cloud', 'Security', 'Design', 'Business', 'IoT & Hardware']
export const FRAMEWORKS = [
  { id: 'static', name: 'HTML / CSS / JavaScript', build: '', out: './', install: '' },
  { id: 'react', name: 'React (Vite)', build: 'npm run build', out: 'dist', install: 'npm install' },
  { id: 'vue', name: 'Vue (Vite)', build: 'npm run build', out: 'dist', install: 'npm install' },
  { id: 'next', name: 'Next.js (Static Export)', build: 'npm run build', out: 'out', install: 'npm install' },
  { id: 'generic', name: 'Static Site (อื่น ๆ)', build: 'npm run build', out: 'public', install: 'npm install' },
]
export const VISIBILITIES: { id: string; th: string; en: string; desc: string }[] = [
  { id: 'private', th: 'ส่วนตัว (Private)', en: 'Private', desc: 'เห็นเฉพาะคุณ' },
  { id: 'instructor', th: 'เฉพาะอาจารย์', en: 'Instructor only', desc: 'อาจารย์ที่เกี่ยวข้องเห็นได้' },
  { id: 'department', th: 'ภายในสาขา', en: 'Department', desc: 'นักศึกษาและอาจารย์ในสาขา' },
  { id: 'public', th: 'Public Showcase', en: 'Public Showcase', desc: 'แสดงในหน้า Showcase สาธารณะ' },
  { id: 'companies', th: 'บริษัทที่ได้รับอนุมัติ', en: 'Approved companies', desc: 'บริษัทที่ผ่านการยืนยันเห็นได้' },
]

export const SKILL_CATS: SkillCat[] = [
  { id: 'dev', name: 'Software Development', nameEn: 'Software Development' },
  { id: 'db', name: 'Database', nameEn: 'Database' },
  { id: 'net', name: 'Network', nameEn: 'Network' },
  { id: 'cloud', name: 'Cloud & DevOps', nameEn: 'Cloud & DevOps' },
  { id: 'sec', name: 'Cybersecurity', nameEn: 'Cybersecurity' },
  { id: 'ai', name: 'AI & Machine Learning', nameEn: 'AI & Machine Learning' },
  { id: 'data', name: 'Data Analytics', nameEn: 'Data Analytics' },
  { id: 'iot', name: 'IoT', nameEn: 'IoT' },
  { id: 'ux', name: 'UX/UI Design', nameEn: 'UX/UI Design' },
  { id: 'biz', name: 'Business & Management', nameEn: 'Business & Management' },
  { id: 'soft', name: 'Soft Skills (ทักษะอ่อน)', nameEn: 'Soft Skills' },
  { id: 'lang', name: 'Language Skills (ภาษา)', nameEn: 'Language Skills' },
]

type S = [string, string, string, string[], string]
const S: S[] = [
  ['html', 'HTML', 'dev', [], 'โครงสร้างหน้าเว็บด้วย HTML5 และ Semantic markup'],
  ['css', 'CSS', 'dev', ['CSS3'], 'การจัดวางและตกแต่งหน้าเว็บ รวมถึง Flexbox/Grid'],
  ['js', 'JavaScript', 'dev', ['JS', 'ECMAScript'], 'ภาษาโปรแกรมหลักของเว็บฝั่ง Client'],
  ['ts', 'TypeScript', 'dev', ['TS'], 'JavaScript ที่มีระบบ Type สำหรับโปรเจกต์ขนาดใหญ่'],
  ['react', 'React', 'dev', ['React.js', 'ReactJS'], 'ไลบรารี UI แบบ Component-based'],
  ['vue', 'Vue', 'dev', ['Vue.js'], 'เฟรมเวิร์ก UI แบบ Progressive'],
  ['next', 'Next.js', 'dev', ['NextJS'], 'เฟรมเวิร์ก React สำหรับ SSR/Static export'],
  ['node', 'Node.js', 'dev', ['NodeJS', 'Express'], 'JavaScript runtime สำหรับพัฒนา Backend'],
  ['python', 'Python', 'dev', ['Py'], 'ภาษาอเนกประสงค์ใช้ใน Data/AI/Automation'],
  ['java', 'Java', 'dev', [], 'ภาษาเชิงวัตถุสำหรับระบบองค์กร'],
  ['php', 'PHP', 'dev', ['Laravel'], 'ภาษาสำหรับพัฒนาเว็บฝั่ง Server'],
  ['csharp', 'C#', 'dev', ['.NET', 'dotnet'], 'ภาษาสำหรับ .NET'],
  ['flutter', 'Flutter', 'dev', ['Dart'], 'พัฒนาแอปมือถือข้ามแพลตฟอร์ม'],
  ['restapi', 'REST API Design', 'dev', ['REST', 'RESTful'], 'ออกแบบและเรียกใช้ API มาตรฐาน REST'],
  ['git', 'Git', 'dev', ['GitHub', 'Version Control'], 'ควบคุมเวอร์ชันซอร์สโค้ด'],
  ['tailwind', 'Tailwind CSS', 'dev', ['Tailwind'], 'Utility-first CSS framework'],
  ['sql', 'SQL', 'db', ['Structured Query Language'], 'ภาษาสอบถามข้อมูลฐานข้อมูลเชิงสัมพันธ์'],
  ['mysql', 'MySQL', 'db', ['MariaDB'], 'ระบบฐานข้อมูลเชิงสัมพันธ์ยอดนิยม'],
  ['postgres', 'PostgreSQL', 'db', ['Postgres'], 'ระบบฐานข้อมูลเชิงสัมพันธ์โอเพนซอร์ส'],
  ['mongo', 'MongoDB', 'db', ['Mongo', 'NoSQL'], 'ฐานข้อมูลแบบเอกสาร'],
  ['dbdesign', 'Database Design', 'db', ['ER Diagram', 'Normalization'], 'ออกแบบ ER และ Normalization'],
  ['netfund', 'Networking Fundamentals', 'net', ['TCP/IP', 'Computer Network'], 'พื้นฐานเครือข่าย TCP/IP, Subnetting'],
  ['cisco', 'Cisco Routing & Switching', 'net', ['CCNA', 'Packet Tracer'], 'กำหนดค่า Router/Switch เบื้องต้น'],
  ['linux', 'Linux Administration', 'net', ['Linux', 'Ubuntu', 'Bash'], 'ดูแลระบบปฏิบัติการ Linux และ Shell'],
  ['wireless', 'Wireless Networking', 'net', ['WLAN', 'Wi-Fi'], 'ออกแบบและดูแลเครือข่ายไร้สาย'],
  ['docker', 'Docker', 'cloud', ['Container'], 'ห่อแอปพลิเคชันด้วย Container'],
  ['cicd', 'CI/CD', 'cloud', ['GitHub Actions', 'Pipeline'], 'ทำ Build/Test/Deploy อัตโนมัติ'],
  ['aws', 'AWS', 'cloud', ['Amazon Web Services', 'Cloud Computing'], 'พื้นฐานบริการคลาวด์ AWS'],
  ['k8s', 'Kubernetes', 'cloud', ['K8s'], 'จัดการ Container ขนาดใหญ่'],
  ['nginx', 'Reverse Proxy (Nginx)', 'cloud', ['Nginx', 'Reverse Proxy'], 'ตั้งค่า Reverse proxy และ HTTPS'],
  ['iac', 'Infrastructure as Code', 'cloud', ['Terraform', 'IaC'], 'จัดการโครงสร้างพื้นฐานด้วยโค้ด'],
  ['secfund', 'Security Fundamentals', 'sec', ['InfoSec'], 'หลักการความมั่นคงปลอดภัยสารสนเทศ'],
  ['pentest', 'Penetration Testing Basics', 'sec', ['Pentest'], 'ทดสอบเจาะระบบเบื้องต้นในสภาพแวดล้อมจำลอง'],
  ['owasp', 'OWASP Top 10', 'sec', ['OWASP', 'Web Security'], 'ช่องโหว่เว็บแอปที่พบบ่อย'],
  ['siem', 'Log Monitoring & SIEM', 'sec', ['SIEM', 'SOC'], 'เฝ้าระวังและวิเคราะห์ Log'],
  ['ml', 'Machine Learning', 'ai', ['ML', 'scikit-learn'], 'การเรียนรู้ของเครื่องแบบมีผู้สอน/ไม่มีผู้สอน'],
  ['dl', 'Deep Learning', 'ai', ['Neural Network'], 'โครงข่ายประสาทเทียมเชิงลึก'],
  ['nlp', 'Natural Language Processing', 'ai', ['NLP'], 'ประมวลผลภาษาธรรมชาติ'],
  ['cv', 'Computer Vision', 'ai', ['OpenCV'], 'การประมวลผลภาพด้วยคอมพิวเตอร์'],
  ['tfpt', 'TensorFlow / PyTorch', 'ai', ['TensorFlow', 'PyTorch'], 'เฟรมเวิร์กสร้างโมเดล Deep Learning'],
  ['promptEng', 'Prompt Engineering', 'ai', ['LLM Prompting'], 'ออกแบบ Prompt สำหรับโมเดลภาษา'],
  ['pandas', 'Pandas', 'data', ['NumPy', 'DataFrame'], 'จัดการข้อมูลตารางด้วย Python'],
  ['powerbi', 'Power BI', 'data', ['PowerBI', 'Tableau'], 'สร้างแดชบอร์ดธุรกิจ'],
  ['stats', 'Statistics', 'data', ['สถิติ'], 'สถิติเชิงพรรณนาและอนุมาน'],
  ['etl', 'Data Pipelines / ETL', 'data', ['ETL', 'Airflow'], 'สร้างท่อข้อมูลและแปลงข้อมูล'],
  ['dataviz', 'Data Visualization', 'data', ['Charts', 'Recharts'], 'สื่อสารข้อมูลด้วยภาพ'],
  ['excel', 'Excel', 'data', ['Spreadsheet', 'Google Sheets'], 'วิเคราะห์ข้อมูลด้วย Spreadsheet'],
  ['arduino', 'Arduino', 'iot', [], 'ไมโครคอนโทรลเลอร์สำหรับงานต้นแบบ'],
  ['rpi', 'Raspberry Pi', 'iot', ['RPi'], 'คอมพิวเตอร์บอร์ดเดียว'],
  ['mqtt', 'MQTT', 'iot', [], 'โปรโตคอลสื่อสารอุปกรณ์ IoT'],
  ['embedded', 'Embedded C', 'iot', ['C', 'Embedded'], 'เขียนโปรแกรมระบบฝังตัว'],
  ['figma', 'Figma', 'ux', [], 'ออกแบบ UI และ Prototype'],
  ['uxresearch', 'UX Research', 'ux', ['User Research'], 'สัมภาษณ์/ทดสอบการใช้งานผู้ใช้'],
  ['uidesign', 'UI Design', 'ux', ['Visual Design'], 'ออกแบบส่วนต่อประสานผู้ใช้'],
  ['proto', 'Prototyping', 'ux', ['Wireframe'], 'สร้างต้นแบบเพื่อทดสอบแนวคิด'],
  ['pm', 'Project Management', 'biz', ['PM'], 'วางแผนและติดตามโครงการ'],
  ['ba', 'Business Analysis', 'biz', ['BA', 'Requirement Analysis'], 'วิเคราะห์ความต้องการทางธุรกิจ'],
  ['agile', 'Agile / Scrum', 'biz', ['Scrum', 'Kanban'], 'พัฒนาซอฟต์แวร์แบบ Agile'],
  ['techwrite', 'Technical Writing', 'biz', ['Documentation'], 'เขียนเอกสารทางเทคนิค'],
  ['teamwork', 'Teamwork', 'soft', ['การทำงานเป็นทีม'], 'ทำงานร่วมกับผู้อื่นอย่างมีประสิทธิภาพ'],
  ['comm', 'Communication', 'soft', ['การสื่อสาร'], 'สื่อสารชัดเจนกับผู้เกี่ยวข้อง'],
  ['problem', 'Problem Solving', 'soft', ['การแก้ปัญหา'], 'วิเคราะห์และแก้ปัญหาอย่างเป็นระบบ'],
  ['present', 'Presentation', 'soft', ['การนำเสนอ'], 'นำเสนอผลงานต่อผู้ฟัง'],
  ['en', 'Technical English', 'lang', ['English'], 'อ่าน/เขียนเอกสารเทคนิคภาษาอังกฤษ'],
  ['jp', 'Japanese Basics', 'lang', ['ภาษาญี่ปุ่น', 'JLPT'], 'ภาษาญี่ปุ่นพื้นฐานสำหรับการทำงาน'],
]
export const SKILLS: Skill[] = S.map(([id, name, cat, aliases, desc]) => ({ id, name, aliases, cat, desc, active: true }))

type C = [string, string, string, string, string, string[], string[], string[], string]
const C: C[] = [
  ['software', 'วิศวกรซอฟต์แวร์', 'Software Engineer', 'Software Development', 'ออกแบบ พัฒนา และดูแลซอฟต์แวร์ตามความต้องการของผู้ใช้', ['js', 'python', 'git', 'restapi', 'sql'], ['java', 'docker', 'cicd', 'agile'], ['Web Development', 'Backend & Database'], 'พัฒนาฟีเจอร์ เขียนทดสอบ และร่วมทบทวนโค้ดในทีม'],
  ['frontend', 'นักพัฒนา Frontend', 'Frontend Developer', 'Software Development', 'สร้างส่วนติดต่อผู้ใช้ของเว็บแอปที่ใช้งานง่ายและตอบสนองทุกอุปกรณ์', ['html', 'css', 'js', 'react', 'ts'], ['tailwind', 'figma', 'git', 'next'], ['Web Development', 'UX/UI Design'], 'พัฒนา UI ด้วย React/TypeScript ทำงานร่วมกับนักออกแบบและ Backend'],
  ['backend', 'นักพัฒนา Backend', 'Backend Developer', 'Software Development', 'พัฒนา API และตรรกะฝั่งเซิร์ฟเวอร์ ดูแลฐานข้อมูล', ['node', 'restapi', 'sql', 'postgres', 'git'], ['docker', 'python', 'cicd', 'dbdesign'], ['Backend & Database', 'Web Development'], 'ออกแบบ API ฐานข้อมูล และดูแลประสิทธิภาพของบริการ'],
  ['fullstack', 'นักพัฒนา Full-Stack', 'Full-Stack Developer', 'Software Development', 'พัฒนาทั้งฝั่งหน้าบ้านและหลังบ้านของระบบเว็บ', ['js', 'react', 'node', 'sql', 'restapi', 'git'], ['ts', 'docker', 'next', 'tailwind'], ['Web Development', 'Backend & Database'], 'รับผิดชอบฟีเจอร์ตั้งแต่ UI ถึงฐานข้อมูล'],
  ['analyst', 'นักวิเคราะห์ข้อมูล', 'Data Analyst', 'Data & AI', 'วิเคราะห์ข้อมูลและนำเสนอข้อมูลเชิงลึกเพื่อสนับสนุนการตัดสินใจ', ['sql', 'excel', 'stats', 'dataviz'], ['powerbi', 'python', 'pandas', 'comm'], ['Data Analytics'], 'ทำความสะอาดข้อมูล สร้างแดชบอร์ด และสรุปผลให้ผู้บริหาร'],
  ['dataeng', 'วิศวกรข้อมูล', 'Data Engineer', 'Data & AI', 'สร้างและดูแลท่อข้อมูลสำหรับการวิเคราะห์', ['python', 'sql', 'etl', 'postgres'], ['docker', 'cicd', 'aws', 'linux'], ['Data Analytics', 'Backend & Database'], 'ออกแบบ Pipeline และ Data Warehouse'],
  ['aieng', 'วิศวกร AI', 'AI Engineer', 'Data & AI', 'พัฒนาและนำโมเดล AI ไปใช้งานในผลิตภัณฑ์', ['python', 'ml', 'dl', 'tfpt'], ['nlp', 'cv', 'docker', 'promptEng'], ['AI & Machine Learning'], 'ฝึกสอนโมเดล ประเมินผล และนำไปให้บริการผ่าน API'],
  ['mleng', 'วิศวกร Machine Learning', 'Machine Learning Engineer', 'Data & AI', 'สร้างระบบ ML ตั้งแต่เตรียมข้อมูลจนถึงการ Deploy', ['python', 'ml', 'stats', 'pandas'], ['docker', 'cicd', 'tfpt', 'etl'], ['AI & Machine Learning', 'Data Analytics'], 'พัฒนา ML pipeline และติดตามประสิทธิภาพโมเดล'],
  ['network', 'วิศวกรเครือข่าย', 'Network Engineer', 'Infrastructure & Cloud', 'ออกแบบ ติดตั้ง และดูแลเครือข่ายองค์กร', ['netfund', 'cisco', 'linux'], ['wireless', 'secfund', 'siem'], ['Network & Infrastructure'], 'กำหนดค่าอุปกรณ์เครือข่ายและแก้ไขปัญหาการเชื่อมต่อ'],
  ['cloud', 'วิศวกรคลาวด์', 'Cloud Engineer', 'Infrastructure & Cloud', 'ออกแบบและดูแลระบบบนคลาวด์', ['linux', 'docker', 'aws', 'nginx'], ['iac', 'k8s', 'cicd', 'secfund'], ['Cloud & DevOps', 'Network & Infrastructure'], 'จัดการทรัพยากรคลาวด์ ความปลอดภัย และต้นทุน'],
  ['devops', 'วิศวกร DevOps', 'DevOps Engineer', 'Infrastructure & Cloud', 'เชื่อมงานพัฒนาและงานปฏิบัติการด้วยระบบอัตโนมัติ', ['linux', 'docker', 'cicd', 'git'], ['k8s', 'iac', 'aws', 'nginx'], ['Cloud & DevOps'], 'สร้าง CI/CD pipeline และเฝ้าระวังระบบ'],
  ['security', 'นักวิเคราะห์ความมั่นคงปลอดภัยไซเบอร์', 'Cybersecurity Analyst', 'Security', 'เฝ้าระวัง วิเคราะห์ภัยคุกคาม และตอบสนองเหตุการณ์', ['secfund', 'owasp', 'siem', 'linux'], ['pentest', 'netfund', 'python'], ['Cybersecurity'], 'วิเคราะห์ Log ประเมินช่องโหว่ และเขียนรายงาน'],
  ['itsupport', 'เจ้าหน้าที่สนับสนุนไอที', 'IT Support', 'Infrastructure & Cloud', 'ดูแลและแก้ไขปัญหาด้านไอทีให้ผู้ใช้งาน', ['netfund', 'linux', 'comm', 'problem'], ['secfund', 'techwrite'], ['Network & Infrastructure', 'Other'], 'ให้บริการ Helpdesk ติดตั้งและบำรุงรักษาเครื่อง'],
  ['uxui', 'นักออกแบบ UX/UI', 'UX/UI Designer', 'Design', 'ออกแบบประสบการณ์และส่วนติดต่อผู้ใช้', ['figma', 'uidesign', 'uxresearch', 'proto'], ['html', 'css', 'comm'], ['UX/UI Design', 'Web Development'], 'ทำ User research, Wireframe และ Prototype'],
  ['iot', 'วิศวกร IoT', 'IoT Engineer', 'IoT & Hardware', 'พัฒนาระบบอุปกรณ์เชื่อมต่ออินเทอร์เน็ต', ['arduino', 'embedded', 'mqtt', 'rpi'], ['python', 'netfund', 'linux'], ['IoT & Hardware'], 'ออกแบบเซนเซอร์โหนดและเชื่อมต่อแพลตฟอร์มข้อมูล'],
  ['ba', 'นักวิเคราะห์ธุรกิจ', 'Business Analyst', 'Business', 'วิเคราะห์ความต้องการและเชื่อมธุรกิจกับทีมเทคนิค', ['ba', 'sql', 'comm', 'techwrite'], ['excel', 'agile', 'powerbi'], ['Business & Management', 'Data Analytics'], 'เก็บ Requirement เขียน User story และติดตามผล'],
  ['coordinator', 'ผู้ประสานงานโครงการ', 'Project Coordinator', 'Business', 'ประสานงานทีมและติดตามความคืบหน้าโครงการไอที', ['pm', 'agile', 'comm', 'teamwork'], ['techwrite', 'present'], ['Business & Management'], 'วางแผนงาน ประชุมติดตาม และจัดทำรายงานโครงการ'],
  ['mobile', 'นักพัฒนาแอปมือถือ', 'Mobile App Developer', 'Software Development', 'พัฒนาแอปพลิเคชันบนมือถือ', ['flutter', 'restapi', 'git', 'js'], ['figma', 'ts', 'sql'], ['Mobile Application'], 'พัฒนาแอปข้ามแพลตฟอร์มและเชื่อมต่อ API'],
  ['qa', 'วิศวกรทดสอบซอฟต์แวร์', 'QA / Test Engineer', 'Software Development', 'ออกแบบและดำเนินการทดสอบเพื่อคุณภาพซอฟต์แวร์', ['problem', 'git', 'js', 'agile'], ['cicd', 'techwrite', 'sql'], ['Web Development', 'Other'], 'เขียน Test case และทำ Test automation เบื้องต้น'],
  ['dba', 'ผู้ดูแลฐานข้อมูล', 'Database Administrator', 'Infrastructure & Cloud', 'ดูแล ปรับแต่ง และสำรองข้อมูลฐานข้อมูล', ['sql', 'mysql', 'postgres', 'dbdesign', 'linux'], ['python', 'secfund', 'cicd'], ['Backend & Database'], 'ดูแล Backup/Recovery และประสิทธิภาพของฐานข้อมูล'],
]
export const CAREERS: Career[] = C.map(([id, title, titleEn, cat, desc, required, recommended, interestCats, jd]) => ({
  id, title, titleEn, cat, desc, required, recommended, interestCats, jd,
  sources: ['ข้อมูลสาธิตภายใน CampusCloud (Demo catalog)'], status: 'active', origin: 'seed', updated: new Date().toISOString(),
}))

export const SKILL_IMPLIES: Record<string, string[]> = {
  react: ['js', 'html', 'css'], next: ['react', 'js'], vue: ['js', 'html', 'css'], ts: ['js'], tailwind: ['css'],
  node: ['js', 'restapi'], mysql: ['sql'], postgres: ['sql'], docker: ['linux'], cicd: ['git'], flutter: ['restapi'],
  tfpt: ['python', 'ml'], pandas: ['python'], dl: ['ml', 'python'], nlp: ['python'], cv: ['python'], arduino: ['embedded'],
}
export const SKILL_LEVEL_TH: Record<string, string> = { insufficient: 'หลักฐานยังไม่เพียงพอ', beginner: 'Beginner', applied: 'Applied', advanced: 'Advanced' }
export const EV_TH: Record<string, string> = { self: 'Self-reported', project: 'Project Evidence', assessment: 'Instructor Assessment', verified: 'Instructor Verified', internship: 'Internship Evidence', certificate: 'Certificate Evidence' }
