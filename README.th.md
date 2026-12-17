<div align="center">

# ai-skill-hub

**ระบบจัดการและซิงก์สกิลสำหรับ AI Coding Agents จากศูนย์กลาง (Stateful AI Skill Manager)**

[English](README.md) · **ภาษาไทย**

</div>

---

## ภาพรวมระบบ

`ai-skill-hub` เป็น Local Web Dashboard แบบ Zero-Dependency สำหรับจัดการและซิงก์สกิลมาตรฐาน `SKILL.md` ไปยัง AI Coding Agents หลายค่ายที่ติดตั้งอยู่บนเครื่องเดียวกัน

### ความสามารถหลัก

| หัวข้อ | รายละเอียด |
|---|---|
| **Zero-Dependency Server** | พัฒนาด้วย Built-in Modules ของ Node.js ล้วน (`node:http`, `node:fs/promises`, `node:child_process`) ไม่มีขั้นตอน `npm install` หรือ Build |
| **ตรวจจับ AI ในเครื่อง** | สแกนโฟลเดอร์ระดับ Global เพื่อแสดงเฉพาะค่าย AI ที่ติดตั้งอยู่จริง พร้อมระบบเลือกและบันทึกการแสดงผลรายค่าย |
| **ซิงก์สองทางแบบแม่นยำ** | แสดงสถานะการติดตั้งจริงบนดิสก์ ติดตั้งเวอร์ชันล่าสุดจาก GitHub ต้นทาง และถอนการติดตั้ง (รวมถึงแพ็กย่อย) โดยไม่กระทบสกิลอื่น |
| **ปรับ Frontmatter อัตโนมัติ** | ตรวจสอบและปรับ YAML Frontmatter (`name` และ `description`) ใน `SKILL.md` ระหว่างติดตั้งให้ตรงตามมาตรฐานแต่ละค่าย |
| **ค้นหาสกิลจาก GitHub** | แสดงอันดับสกิล `agent-skills` ยอดนิยม 10 อันดับแยกตาม วัน / สัปดาห์ / เดือน / ปี และค้นหา Repo ทั่ว GitHub ด้วยคำค้นหาหรือ `owner/repo` |
| **ตรวจสอบเวอร์ชัน** | เปรียบเทียบ Commit SHA ที่ติดตั้งไว้กับ Branch ต้นทางบน GitHub ผ่าน `git ls-remote` หรือ GitHub API |

---

## ข้อกำหนดของระบบ

- **Node.js 18 ขึ้นไป** ([nodejs.org](https://nodejs.org/))
- **Git** *(ทางเลือก; หากไม่มีในเครื่อง ระบบจะดาวน์โหลดไฟล์ ZIP จาก GitHub ผ่าน HTTPS และแตกไฟล์ด้วยคำสั่ง `tar` ของระบบ)*

---

## วิธีใช้งาน

### 1. รันผ่าน `npx`

```bash
npx --yes github:ballsincekid-hub/ai-skill-hub
```

คำสั่งนี้จะสตาร์ท Local HTTP Server และเปิดหน้า Dashboard ในเบราว์เซอร์อัตโนมัติ

### 2. รันจากไฟล์ Runtime ZIP (Windows)

1. ดาวน์โหลด [`ai-skill-hub-win.zip`](https://github.com/ballsincekid-hub/ai-skill-hub/releases/latest/download/ai-skill-hub-win.zip) *(มีเฉพาะไฟล์สำหรับรันระบบ ไม่รวม `docs/`, `tests/` และ `.agents/`)*
2. แตกไฟล์ออกจาก Archive
3. ดับเบิลคลิกไฟล์ `run.bat`

### 3. รันจากซอร์สโค้ด

```bash
git clone https://github.com/ballsincekid-hub/ai-skill-hub.git
cd ai-skill-hub
npm start
```

บน Windows สามารถเปิดผ่าน `run.bat` เพื่อสตาร์ท Server และเปิด `http://127.0.0.1:3456` ได้เช่นกัน

---

## ค่าย AI ที่รองรับ

| ค่าย AI | โฟลเดอร์ที่ใช้ตรวจจับ | โฟลเดอร์ติดตั้งสกิล (Global) |
|---|---|---|
| **Antigravity / Gemini** | `~/.gemini/config` หรือ `~/.gemini` | `~/.gemini/config/skills` *(และ `plugins/` สำหรับแพ็ก)* |
| **Claude Code** | `~/.claude` | `~/.claude/skills` |
| **Codex** | `~/.codex` | `~/.codex/skills` |
| **Cursor** | `~/.cursor` | `~/.cursor/skills` |
| **GitHub Copilot** | `~/.copilot` | `~/.copilot/skills` |
| **Windsurf** | `~/.codeium/windsurf` | `~/.codeium/windsurf/skills` |
| **OpenCode** | `~/.config/opencode` | `~/.config/opencode/skills` |
| **ZCode (Z.ai)** | `~/.zcode` | `~/.zcode/skills` |
| **OpenClaw** | `~/.openclaw` | `~/.openclaw/skills` |
| **Cline / Roo Code / Kiro / Trae / Amp / Goose / Augment / Continue / Factory Droid** | `~/.cline`, `~/.roo`, `~/.kiro`, `~/.trae`, `~/.config/amp`, `~/.config/goose`, `~/.augment`, `~/.continue`, `~/.factory` | `<detectPath>/skills` |

---

## โครงสร้างโปรเจค

```text
ai-skill-hub/
├── run.bat                         # ตัวเปิดใช้งานบน Windows
├── catalog.json                    # สารบัญหมวดหมู่และรายชื่อสกิลคัดสรร
├── package.json                    # ข้อมูลแพ็กเกจ, bin entry และรายการไฟล์สำหรับเผยแพร่
├── AGENTS.md                       # กฎและแนวทางการพัฒนาประจำโปรเจค
├── src/
│   ├── server.js                   # Local HTTP Server และ JSON API
│   ├── agents.js                   # ตัวตรวจจับ AI Agents ระดับ Global
│   ├── catalog.js                  # ตัวโหลดและตรวจสอบความถูกต้องของ catalog.json
│   ├── github-fetcher.js           # ตัวดึงไฟล์ล่าสุดและตรวจสอบ Commit SHA
│   ├── trending.js                 # ตัวดึง Trending Top 10, ค้นหา และวิเคราะห์โครงสร้าง Repo
│   ├── installer.js                # ตัวติดตั้งแบบ Async Atomic, ปรับ Frontmatter และถอนการติดตั้ง
│   └── public/                     # หน้าเว็บ Precision HUD Dashboard (Vanilla HTML/CSS/JS)
├── .agents/skills/add-hub-skill/   # Project Skill สำหรับเพิ่มรายการใน catalog.json
├── .github/workflows/release.yml   # Workflow สร้างและเผยแพร่ Runtime ZIP อัตโนมัติ
└── tests/                          # ชุดทดสอบอัตโนมัติ (node --test)
```

---

## การรันชุดทดสอบ

```bash
npm test
```
