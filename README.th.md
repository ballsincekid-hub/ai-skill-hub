<div align="center">

# ai-skill-hub

**ระบบจัดการและซิงก์สกิลสำหรับ AI Coding Agents จากศูนย์กลาง (Stateful AI Skill Manager)**

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-10B981?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero-0EA5E9?style=flat-square)](#ภาพรวมระบบ)
[![License](https://img.shields.io/badge/License-MIT-64748B?style=flat-square)](LICENSE)

<br>

[![ดาวน์โหลด ai-skill-hub-win.zip](https://img.shields.io/badge/DOWNLOAD_RUNTIME_ZIP-ai--skill--hub--win.zip-0EA5E9?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/ballsincekid-hub/ai-skill-hub/releases/latest/download/ai-skill-hub-win.zip)

<br>

[English](README.md) · **ภาษาไทย**

<br><br>

<img src="docs/assets/dashboard-preview.png" alt="ai-skill-hub Precision HUD Dashboard" width="100%" />

</div>

---

## ภาพรวมระบบ

`ai-skill-hub` เป็น Local Web Dashboard แบบ Zero-Dependency สำหรับจัดการและซิงก์สกิลมาตรฐาน `SKILL.md` ไปยัง AI Coding Agents หลายค่ายที่ติดตั้งอยู่บนเครื่องเดียวกัน

ระบบจะสแกนหาโฟลเดอร์ Global ของค่าย AI ที่มีอยู่จริงในเครื่อง เทียบสถานะกับคลังสกิล (`catalog.json`) และเปิดให้ติดตั้ง อัปเดต หรือถอนการติดตั้งข้ามค่ายได้จากหน้าจอ **Precision HUD** หน้าเดียว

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

คำสั่งนี้จะสตาร์ท Local HTTP Server และเปิดหน้า Dashboard ในเบราว์เซอร์อัตโนมัติ (สามารถส่ง `--no-open` เพื่อรันโดยไม่เปิดเบราว์เซอร์ หรือกำหนด `PORT=<number>` เพื่อระบุพอร์ตเองได้)

### 2. รันจากไฟล์ Runtime ZIP (Windows)

> **[ดาวน์โหลด `ai-skill-hub-win.zip` (เวอร์ชันล่าสุด)](https://github.com/ballsincekid-hub/ai-skill-hub/releases/latest/download/ai-skill-hub-win.zip)** — *มีเฉพาะไฟล์สำหรับรันระบบ ไม่รวม `docs/`, `tests/` และ `.agents/`*

1. แตกไฟล์ออกจาก Archive
2. ดับเบิลคลิกไฟล์ `run.bat`

### 3. รันจากซอร์สโค้ด

```bash
git clone https://github.com/ballsincekid-hub/ai-skill-hub.git
cd ai-skill-hub
npm start
```

บน Windows สามารถเปิดผ่าน `run.bat` เพื่อสตาร์ท Server และเปิด `http://127.0.0.1:3456` ได้เช่นกัน (หากพอร์ต `3456` ไม่ว่าง ระบบจะสุ่มพอร์ตว่างให้อัตโนมัติ)

---

## คู่มือการใช้งานหน้าเว็บ

### แท็บที่ 1: จัดการสกิล (Catalog)

- **การ์ดสถานะ AI และการเลือกค่ายที่แสดง:** ด้านบนแสดงค่าย AI ที่ตรวจพบในเครื่องพร้อมโลโก้และโฟลเดอร์ปลายทาง กดปุ่ม **`⚙ เลือก AI ที่แสดง`** เพื่อเลือกเปิด-ปิดค่าย AI ที่ต้องการแสดงในตาราง โดยค่าที่เลือกจะถูกบันทึกไว้ใน `~/.ai-skill-hub-prefs.json` และจำไว้ในการเปิดครั้งถัดไป
- **ความหมายของสถานะในตาราง Matrix:**
  - **`✓` สีฟ้าทึบ** — ติดตั้งอยู่แล้วบนดิสก์
  - **`+` สีเขียว** — เลือกรอติดตั้ง (ดึงไฟล์ล่าสุดจาก GitHub เมื่อกดบันทึก)
  - **`−` สีแดง** — เลือกรอถอนการติดตั้ง (ลบไฟล์ของสกิลนั้นออกเมื่อกดบันทึก)
  - **`✓` เส้นประ (`ลงผ่าน Plugin`)** — ตรวจพบว่าติดตั้งผ่านระบบ Plugin ภายในของค่ายนั้น (เช่น Claude/Codex) เมื่อคลิกจะมีหน้าต่างอธิบายและปุ่มให้เลือกติดตั้งลง `skills/` แทนได้
- **การจัดการแบบกลุ่มและการค้นหา:** ค้นหาจากชื่อหรือคำอธิบาย กรองตามหมวดหมู่ พับ/กางหมวดหมู่ หรือกดเลือกทั้งแถว (ทุก AI ที่แสดง), ทั้งคอลัมน์ (AI ตัวเดียว) หรือทั้งหมวดได้
- **ยอดดาวและตัวเช็คอัปเดต:** แสดงยอดดาว GitHub ของแต่ละสกิล (Cache 15 นาที) และมีปุ่ม **`⚡ เช็คอัปเดตล่าสุด`** เพื่อเทียบ Commit SHA ที่ติดตั้งไว้กับ Branch ต้นทางบน GitHub
- **สลับ Theme:** กดปุ่ม `☀ / ☾ Theme` ด้านบนขวาเพื่อสลับโหมดมืด/สว่าง (บันทึกใน `localStorage`)

### แท็บที่ 2: หาสกิลจาก GitHub

- **ค้นหาสกิลทั่ว GitHub:** พิมพ์คำค้นหา (`topic:agent-skills` และ `topic:skills`) หรือพิมพ์ `owner/repo` โดยตรง (เช่น `obra/superpowers`)
- **Trending Top 10:** แสดงสกิล `agent-skills` ยอดนิยม 10 อันดับที่สร้างในช่วง **วันนี้ (24 ชม.)**, **สัปดาห์นี้ (7 วัน)**, **เดือนนี้ (30 วัน)** หรือ **ปีนี้ (365 วัน)**
- **การดำเนินการ:**
  - **`+ เพิ่มเข้า Catalog`** — ตรวจสอบโครงสร้าง Repo ผ่าน GitHub API เพื่อจำแนกรูปแบบ (`single`, `per-agent` หรือ `pack`) และบันทึกลง `catalog.json`
  - **`ติดตั้งลงทุก AI ทันที`** — ดึงไฟล์และติดตั้งลงทุกค่าย AI ที่ตรวจพบในเครื่อง

---

## รายชื่อสกิลตั้งต้นใน Catalog (17 สกิล)

<details>
<summary>ดูรายชื่อสกิลทั้งหมด 17 รายการแยกตามหมวดหมู่</summary>

| หมวดหมู่ | รายชื่อสกิล |
|---|---|
| **กระบวนการทำงาน & วิศวกรรมซอฟต์แวร์** | `superpowers` (`obra/superpowers`), `mattpocock-skills` (`mattpocock/skills`), `ponytail` (`DietrichGebert/ponytail`), `gstack` (`garrytan/gstack`), `anthropics-skills` (`anthropics/skills`), `vercel-agent-skills` (`vercel-labs/agent-skills`) |
| **ออกแบบ UI/UX, Frontend & Diagrams** | `impeccable` (`pbakaus/impeccable`), `ui-ux-pro-max` (`nextlevelbuilder/ui-ux-pro-max-skill`), `taste-skill` (`Leonxlnx/taste-skill`), `open-pencil` (`open-pencil/open-pencil`), `diagram-design` (`cathrynlavery/diagram-design`) |
| **วิเคราะห์ Codebase, สถาปัตยกรรม & Research** | `archify` (`tt-a1i/archify`), `understand-anything` (`KnowifyLab/Understand-Anything`), `rea` (`morluto/rea`), `last30days-skill` (`mvanhorn/last30days-skill`) |
| **ทดสอบระบบ & เชื่อมต่อเครื่องมือ** | `mobile-agent-testers` (`pierridotite/mobile-agent-testers`), `aipass-bridge-coordinator` (`Naovaf1/aipass-bridge-coordinator`) |

</details>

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

## รายละเอียดทางเทคนิคและความปลอดภัย

- **ติดตั้งแบบ Atomic และ Non-Blocking:** ดึงไฟล์จาก GitHub ลง `os.tmpdir()` เพียงครั้งเดียวต่อการซิงก์ คัดลอกและจัดเตรียมผ่าน `node:fs/promises` เพื่อไม่ให้บล็อก Event Loop แล้วสลับโฟลเดอร์ปลายทางแบบ Atomic (พร้อมระบบลองซ้ำและ Fallback เมื่อติด Lock `EPERM`/`EBUSY` บน Windows)
- **ปรับ Frontmatter อัตโนมัติ:** ตรวจสอบไฟล์ `SKILL.md` ทุกตัวให้มี `name` ตรงกับชื่อโฟลเดอร์และ `description` ที่ไม่ว่างเปล่า โดยคงค่า YAML แบบหลายบรรทัดไว้ครบถ้วน
- **ถอนการติดตั้งแพ็กอย่างสะอาด:** บันทึกพาธที่ติดตั้งไว้ใน `<skillsDir>/.ai-skill-hub.json` ควบคู่กับ `knownPackSkills` ใน `catalog.json` เพื่อลบสกิลย่อยครบทุกตัวโดยไม่กระทบสกิลอื่นของผู้ใช้
- **ความปลอดภัยของ Local Server:** ตรวจสอบ `Host` (`127.0.0.1` / `localhost` / `[::1]`), `Origin` และ `Content-Type: application/json` บนคำสั่ง `POST` รวมถึงตรวจสอบขอบเขตพาธ (`resolveInside`) และการ Escape HTML/URL บนหน้าเว็บ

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

---

## ข้อจำกัดความรับผิดชอบ

- สกิลที่อยู่ใน `catalog.json` เป็นของเจ้าของแต่ละราย และอยู่ภายใต้สัญญาอนุญาตของ repo ต้นทาง โปรเจคนี้เพียงรวบรวมรายการและดึงไฟล์จาก GitHub ลงเครื่องของผู้ใช้โดยตรง ไม่ได้เก็บหรือแจกจ่ายไฟล์ของสกิลเหล่านั้น
- ชื่อและโลโก้ของค่าย AI เป็นเครื่องหมายการค้าของเจ้าของ ใช้เพื่อระบุเครื่องมือที่รองรับเท่านั้น โปรเจคนี้ไม่มีส่วนเกี่ยวข้องหรือได้รับการรับรองจากเจ้าของเหล่านั้น
- สกิลคือคำสั่งที่ AI เอเจนต์ของคุณจะทำตาม ควรตรวจสอบก่อนติดตั้งทุกครั้ง ซอฟต์แวร์นี้ให้ใช้ตามสภาพ "as is" โดยไม่มีการรับประกันใดๆ (ดู [LICENSE](LICENSE))
