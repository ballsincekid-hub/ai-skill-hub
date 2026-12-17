<div align="center">

# ai-skill-hub

**คลังสกิลคัดสรรและแผงควบคุมการติดตั้งกลาง (Stateful AI Skill Manager) สำหรับซิงก์สกิลไปยัง AI Coding Agents หลายค่ายในเครื่องเดียว**

[English](README.md) | ภาษาไทย

</div>

---

## ภาพรวม (Overview)

หากคุณใช้ AI Coding Agents หลายค่ายในเครื่องเดียวกัน (เช่น Antigravity / Gemini, Claude Code, Codex, Cursor, GitHub Copilot, Windsurf, OpenCode) การตามลงสกิลชุดโปรดทีละค่ายหรือเวลาเปลี่ยนเครื่องใหม่มักยุ่งยากและไม่เท่ากัน

**`ai-skill-hub`** ช่วยแก้ปัญหานี้ด้วยหน้าเว็บ Local Dashboard ที่ไม่ต้องลง `npm install` หรือ Build ใดๆ เพียงโคลนโปรเจคแล้วดับเบิลคลิก `run.bat` ก็สามารถจัดการสกิลทั้งหมดได้จากหน้า **Precision HUD Matrix** หน้าเดียว:

- **Zero-Dependency เปิดติดทันที:** พัฒนาด้วย Built-in Modules ของ Node.js ล้วน ไม่ต้องโหลด `node_modules`
- **ตรวจจับเฉพาะ AI ที่มีในเครื่องจริง:** สแกนหา AI Agents ระดับ Global ในเครื่อง และแสดงเฉพาะค่ายที่ติดตั้งอยู่
- **ซิงก์สองทางแบบแม่นยำ (Declarative Two-Way Sync):**
  - เปิดมาตรวจเจอสกิลที่ลงไว้แล้วจะติ๊กถูกให้อัตโนมัติ
  - ติ๊กเพิ่มแล้วกด Save เพื่อดึงเวอร์ชันล่าสุดจาก GitHub ต้นทางมาติดตั้ง
  - ติ๊กออกเพื่อถอนการติดตั้งอย่างสะอาด (รวมถึงสกิลแบบแพ็กอย่าง `superpowers` หรือ `ui-ux-pro-max`) โดยไม่แตะต้องสกิลอื่นของผู้ใช้
- **ปรับ Frontmatter อัตโนมัติ:** ตรวจสอบและเติม `name` กับ `description` ใน `SKILL.md` ให้ถูกต้องตามมาตรฐานทุกค่าย
- **หาสกิลจาก GitHub (Trending Top 10 & Search):** ดูอันดับสกิล AI มาแรง Top 10 แยกตาม วัน / สัปดาห์ / เดือน / ปี หรือค้นหาสกิลทั่ว GitHub ด้วยคำค้นหา / `owner/repo` แล้วกดเพิ่มเข้า Catalog หรือติดตั้งลงทุก AI ได้ทันที
- **เช็คอัปเดตล่าสุด:** เทียบ Commit SHA กับ GitHub ต้นทางได้ในคลิกเดียว

---

## ค่าย AI ที่รองรับ

| ค่าย AI | โฟลเดอร์ที่ใช้ตรวจจับ | โฟลเดอร์ติดตั้งสกิล (Global) |
|---|---|---|
| **Antigravity / Gemini** | `~/.gemini/config` หรือ `~/.gemini` | `~/.gemini/config/skills` (และ `plugins/` สำหรับสกิลแบบ Pack) |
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

## สิ่งที่ต้องมีในเครื่อง

- **Node.js 18 ขึ้นไป** ([ดาวน์โหลด Node.js](https://nodejs.org/))
- **Git** (แนะนำสำหรับ `git clone` แบบเร็ว หากไม่มีระบบจะสลับไปโหลดไฟล์ ZIP จาก GitHub แล้วแตกไฟล์ด้วย `tar` ของ Windows อัตโนมัติ)

---

## วิธีเริ่มต้นใช้งาน

ไม่ว่าจะเลือกวิธีไหน ทุกวิธีจะเปิดหน้า **Precision HUD Dashboard** ตัวเดียวกันบนเครื่องของคุณครับ:

### วิธีที่ 1: รันด้วยคำสั่งเดียวผ่าน `npx` (ไม่ต้อง Clone, ไม่ต้องโหลด ZIP)
```bash
npx --yes github:ballsincekid-hub/ai-skill-hub
```
ระบบจะสตาร์ท Local Server และเปิดเบราว์เซอร์ให้อัตโนมัติ

### วิธีที่ 2: ดาวน์โหลดไฟล์ ZIP เฉพาะตัวรัน (ไม่ต้องใช้ Git / ไม่ต้องเปิด Terminal)
1. [**กดดาวน์โหลด `ai-skill-hub-win.zip` (เฉพาะไฟล์สำหรับใช้งาน)**](https://github.com/ballsincekid-hub/ai-skill-hub/releases/latest/download/ai-skill-hub-win.zip) *(มีเฉพาะไฟล์สำหรับรันจริง — ไม่ติด `docs/`, `tests/`, และ `.agents/` ไปด้วย)*
2. แตกไฟล์ ZIP ออกมา
3. ดับเบิลคลิกไฟล์ **`run.bat`** ระบบจะเปิด Local Server และเด้งหน้าเว็บ Dashboard ขึ้นมาให้ทันที

### วิธีที่ 3: Git Clone (สำหรับนักพัฒนาหรือผู้ที่ต้องการเพิ่มสกิลเข้า Catalog)
```bash
git clone https://github.com/ballsincekid-hub/ai-skill-hub.git
cd ai-skill-hub
```
- **บน Windows:** ดับเบิลคลิก **`run.bat`**
- **ผ่าน Terminal:** `npm start` (จากนั้นเปิด `http://127.0.0.1:3456`)

---

## โครงสร้างโปรเจค

```text
ai-skill-hub/
├── run.bat                         # ไฟล์ดับเบิลคลิกรันบน Windows
├── catalog.json                    # สารบัญหมวดหมู่และรายชื่อสกิลคัดสรร
├── package.json                    # ข้อมูลโปรเจคและคำสั่งรัน/เทสต์ (ไม่มี dependencies)
├── src/
│   ├── server.js                   # Local HTTP Server และ JSON API
│   ├── agents.js                   # ตัวตรวจจับ AI Agents ในเครื่อง
│   ├── catalog.js                  # ตัวโหลดและตรวจสอบ catalog.json
│   ├── github-fetcher.js           # ตัวดึงไฟล์ล่าสุดและเช็ค Commit SHA จาก GitHub
│   ├── trending.js                 # ตัวดึง Trending Top 10, ค้นหาสกิล และวิเคราะห์โครงสร้าง Repo
│   ├── installer.js                # ตัวติดตั้งแบบ Atomic, ปรับ Frontmatter และถอนการติดตั้ง
│   └── public/                     # หน้าเว็บ Precision HUD Dashboard (Vanilla HTML/CSS/JS)
├── .agents/skills/add-hub-skill/   # Project Skill สำหรับให้ AI ช่วยเพิ่มสกิลใหม่เข้า catalog.json
└── tests/                          # ชุดทดสอบอัตโนมัติ (node --test)
```

---

## การเพิ่มสกิลใหม่เข้าโปรเจค

โปรเจคนี้มี Project Skill ประจำโปรเจคอยู่ที่ [`.agents/skills/add-hub-skill/SKILL.md`](.agents/skills/add-hub-skill/SKILL.md) เมื่อเปิดโฟลเดอร์โปรเจคใน AI Coding Agent คุณสามารถส่งลิงก์ GitHub ของสกิลใหม่ให้ AI ช่วยวิเคราะห์และเพิ่มลง `catalog.json` แล้ว `git commit` & `git push` ได้ทันที

---

## การรันชุดทดสอบ (Tests)

```bash
npm test
```
