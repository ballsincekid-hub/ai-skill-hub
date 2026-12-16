# เอกสารออกแบบระบบ (Design Specification): `ai-skill-hub`

- **วันที่:** 2026-12-16
- **คลังโปรเจค:** `https://github.com/ballsincekid-hub/ai-skill-hub.git`
- **กลุ่มเป้าหมายหลัก:** Windows PC (รองรับการทำงานข้ามเครื่องเมื่อย้ายเครื่องใหม่ หรือเมื่อมีผู้อื่น Clone โปรเจคไปใช้งาน)

---

## 1. เจตนารมณ์และที่มา (Intent & Why)

ผู้ใช้งานมี AI Coding Agents ติดตั้งอยู่ในเครื่องหลายค่าย (เช่น Antigravity/Gemini, Claude Code, Codex, Cursor, GitHub Copilot ฯลฯ) และมีชุด Skill คุณภาพสูงที่คัดสรรไว้ใช้งานประจำ (เช่น `superpowers`, `impeccable`, `ui-ux-pro-max`) ปัญหาเดิมคือสกิลกระจายตัวไม่เท่ากันในแต่ละ AI เวลาลงสกิลใหม่ต้องตามลงทีละค่าย และเมื่อย้ายเครื่องหรืออยากแชร์ชุดสกิลที่คัดไว้ให้คนอื่นเอาไปลงตาม ก็ไม่มีหน้าปัดกลางที่จัดการได้สะดวก

**`ai-skill-hub`** จึงถูกสร้างเป็น **"คลังสกิลคัดสรรและแผงควบคุมการติดตั้งกลาง (Stateful AI Skill Manager)"** ที่เมื่อโคลนโปรเจคไปบนเครื่อง Windows แล้วดับเบิลคลิก `run.bat` จะเปิดหน้าเว็บ Local Dashboard ขึ้นมาสแกนหา AI ที่มีอยู่จริงในเครื่อง เช็คสถานะว่าสกิลในคลังตัวไหนถูกติดตั้งไว้แล้วบ้าง (แสดงเครื่องหมายติ๊กถูกตามความจริง) ผู้ใช้สามารถติ๊กเพิ่มเพื่อดึงเวอร์ชันล่าสุดจาก GitHub ต้นทางมาติดตั้ง หรือติ๊กออกเพื่อถอนสกิลนั้นออกจาก AI ค่ายนั้น แล้วกด **Save** เพื่อซิงก์สถานะให้ตรงตามที่เลือกในครั้งเดียว

---

## 2. เป้าหมาย ขอบเขต และข้อห้าม (Goals, Non-Goals, Anti-Goals)

### เป้าหมายหลัก (Goals)
1. **เปิดใช้งานง่ายในคลิกเดียวบน Windows:** ดับเบิลคลิก `run.bat` แล้วสตาร์ท Local Server เปิดหน้าเว็บ Dashboard ใน Browser ได้ทันทีโดยไม่ต้องรอ `npm install` หรือ Build
2. **ตรวจจับเฉพาะ AI ที่มีในเครื่องจริง:** สแกนหา AI Agents ที่รองรับในระดับ Global ของเครื่อง และแสดงคอลัมน์เฉพาะตัวที่ติดตั้งอยู่ในเครื่องนั้นเท่านั้น (ตัวที่ไม่มีในเครื่องซ่อนทิ้งทั้งหมด)
3. **แสดงเฉพาะสกิลที่คัดไว้ในโปรเจค (Scoped Curated Catalog):** หน้าเว็บแสดงเฉพาะสกิลที่เจ้าของโปรเจคลงทะเบียนไว้ใน `catalog.json` เท่านั้น แบ่งเป็นหมวดหมู่ (Category Group) ชัดเจนในรูปแบบตาราง Matrix (แถว = สกิล, คอลัมน์ = AI ในเครื่อง)
4. **ซิงก์สถานะสองทางแบบแม่นยำ (Declarative Two-Way Sync):**
   - เปิดมาตรวจเจอว่ามีอยู่แล้ว -> ติ๊กถูกไว้ให้
   - ติ๊กเพิ่ม + กด Save -> ดึงเวอร์ชันล่าสุดสดๆ จาก GitHub ต้นทางของผู้พัฒนาสกิลมาติดตั้งลงระดับ Global ของ AI ตัวนั้น
   - ติ๊กออก + กด Save -> ถอนสกิลนั้น (รวมถึงสกิลย่อยทั้งหมดกรณีเป็นแพ็กรวมอย่าง `superpowers`) ออกจาก AI ตัวนั้นอย่างสะอาด
5. **ได้เวอร์ชันล่าสุดเสมอ + อัปเดตง่าย:** ดึงไฟล์จาก GitHub ต้นทาง ณ เวลาติดตั้ง พร้อมฟังก์ชันเช็คและกดอัปเดตสกิลที่ลงไว้แล้วให้เป็นเวอร์ชันล่าสุด
6. **เจ้าของโปรเจคเพิ่มสกิลใหม่ในอนาคตได้ง่าย:** มี Project Skill ประจำโปรเจค (`add-hub-skill`) ให้เจ้าของโปรเจคโยนลิงก์ GitHub สกิลใหม่ให้ AI ช่วยวิเคราะห์และเพิ่มเข้า `catalog.json` เพื่อ `git commit` & `git push` ขึ้น GitHub ของตัวเองได้ทันที

### สิ่งที่ไม่ทำในขอบเขตนี้ (Non-Goals)
- ไม่ทำระบบติดตั้งสกิลแยกตามโฟลเดอร์โปรเจคย่อย (Project-level scope) — เน้นลงแบบ **Global ระดับเครื่อง** อย่างเดียวให้หน้าจอคลีนและจบในหน้าเดียว
- ไม่ทำช่องให้ผู้ใช้ปลายทางวางลิงก์ GitHub มั่วๆ หน้าเว็บ — รายชื่อสกิลถูกควบคุมผ่าน `catalog.json` ของโปรเจคเท่านั้น
- ไม่ดึงรายชื่อสกิลอื่นที่ติดมากับ AI แต่ละค่าย (ซึ่งไม่ได้อยู่ใน `catalog.json`) มาแสดงบนหน้าจอ

### สิ่งที่ห้ามเกิดเด็ดขาด (Anti-Goals)
- **ห้ามแตะต้องหรือลบสกิลอื่นของผู้ใช้** ที่ไม่ได้อยู่ในรายการที่ผู้ใช้เพิ่งกดติ๊กออก
- **ห้ามทิ้งไฟล์ครึ่งๆ กลางๆ** หากเน็ตหลุดหรือโหลดจาก GitHub ไม่สำเร็จระหว่างติดตั้ง (ต้องโหลดลง Temp ให้เสร็จสมบูรณ์ก่อนสลับวางไฟล์จริง)
- **ห้ามทิ้งไฟล์ขยะตกค้าง** เมื่อติ๊กถอนสกิลแบบแพ็กรวม (เช่น `superpowers` ที่มี 15 สกิลย่อย เวลาติ๊กออกต้องลบครบทั้ง 15 ตัว)

---

## 3. ข้อจำกัดและสภาพแวดล้อม (Constraints)

- **ระบบปฏิบัติการหลัก:** Windows 10/11 (ใช้ `run.bat` เป็นตัวเปิดหลัก แต่โค้ด Node.js ใช้ `os.homedir()` และ `path.join()` เพื่อให้รันข้ามแพลตฟอร์มได้ด้วย)
- **Runtime ในเครื่อง:** Node.js 18+ (เครื่องสาย AI Coding CLI มี Node.js ติดตั้งอยู่แล้ว หากไม่มี `run.bat` ต้องแจ้งเตือนภาษาไทย/อังกฤษอย่างชัดเจนว่าจะดาวน์โหลด Node.js ได้ที่ไหน)
- **ความต่างของแต่ละค่าย AI:**
  - **Antigravity / Gemini:** บังคับว่า `SKILL.md` ต้องมี YAML Frontmatter ที่มี `name` (ตรงกับชื่อโฟลเดอร์) และ `description` ไม่ว่างเปล่า มิฉะนั้นสกิลจะถูกข้าม และรองรับระบบ `plugins/<name>/plugin.json`
  - **Claude Code:** อ่านสกิลจาก `~/.claude/skills/<name>/SKILL.md` และอาจมีสกิลที่ผู้ใช้เคยลงผ่านระบบ Marketplace เดิมอยู่ใน `~/.claude/plugins/installed_plugins.json`
  - **สกิลบางตัวแยกไฟล์ตามค่าย AI:** เช่น `pbakaus/impeccable` เตรียมโฟลเดอร์แยกไว้ใน Repo ต้นทางแล้ว (`.gemini/skills/impeccable`, `.claude/skills/impeccable`, `.cursor/skills/impeccable` ฯลฯ) ระบบจึงต้องเลือก Subpath ให้ตรงค่าย AI ปลายทาง

---

## 4. ทางเลือกทางเทคนิคและการตัดสินใจ (Approaches & Tradeoffs)

ระหว่างออกแบบได้พิจารณา 3 แนวทาง:

1. **แนวทาง A (แนวทางที่เลือก): Pure Node.js Zero-Dependency Server + Modern Single-Page Web UI**
   - ใช้ Built-in Modules ของ Node.js (`node:http`, `node:fs`, `node:path`, `node:child_process`, `node:os`, `fetch`) โดยไม่ต้องพึ่ง External npm packages เลย
   - **ข้อดี:** โคลนโปรเจคมาแล้วดับเบิลคลิก `run.bat` เปิดติดทันทีในเสี้ยววินาที ไม่ต้องรอ `npm install` โหลด `node_modules` หลายร้อย MB ไม่ต้องมี Build step และดูแลรักษาง่ายในระยะยาว
   - **ข้อแลกเปลี่ยน:** เขียน UI ด้วย Modern Vanilla JS + HTML/CSS แทนการใช้เฟรมเวิร์กใหญ่อย่าง React ซึ่งเหมาะสมมากเพราะแอปเป็นหน้า Matrix Dashboard หน้าเดียว
2. **แนวทาง B: React + Vite + Express**
   - **ข้อดี:** แยก Component ตามมาตรฐานเว็บขนาดใหญ่
   - **ข้อแลกเปลี่ยน:** ต้องรอ `npm install` และ Build ก่อนใช้งาน เกินความจำเป็นและลดความสะดวกตอนโคลนไปรันเครื่องใหม่
3. **แนวทาง C: Windows PowerShell HTTP Server + Web UI**
   - **ข้อดี:** รันได้แม้เครื่องไม่มี Node.js
   - **ข้อแลกเปลี่ยน:** จัดการ JSON, REST API, Concurrent downloads และ Error handling ซับซ้อนกว่า Node.js มาก

**สรุป:** ผู้ใช้งานเลือก **แนวทาง A** เพราะตอบโจทย์ความเร็ว ความเบา และประสบการณ์คลิกรันติดทันทีหลัง `git clone`

---

## 5. รายละเอียดสถาปัตยกรรมและการทำงาน (Detailed Design)

### 5.1 โครงสร้างไฟล์ของโปรเจค (`ai-skill-hub`)

```text
ai-skill-hub/
├── run.bat                         # ไฟล์ดับเบิลคลิกรันบน Windows (เช็ค Node -> เปิด Server -> เด้ง Browser)
├── catalog.json                    # สารบัญหมวดหมู่และรายชื่อสกิลคัดสรรพร้อม GitHub URL ต้นทาง
├── package.json                    # Metadata โปรเจค + คำสั่ง npm start / npm test (dependencies: ไม่มี)
├── README.md                       # คู่มือใช้งานภาษาไทยเข้าใจง่าย
├── src/
│   ├── server.js                   # Local HTTP Server + JSON API
│   ├── agents.js                   # ตัวสแกนตรวจจับ AI ในเครื่องและ Path ระดับ Global
│   ├── catalog.js                  # ตัวโหลดและตรวจสอบความถูกต้องของ catalog.json
│   ├── github-fetcher.js           # ตัวดึงไฟล์เวอร์ชันล่าสุดและเช็ค Commit SHA จาก GitHub
│   ├── installer.js                # ตัวเช็คสถานะ ติดตั้ง ปรับ Frontmatter และถอนการติดตั้ง
│   └── public/
│       ├── index.html              # โครงหน้าเว็บ Dashboard
│       ├── styles.css              # ดีไซน์ UI โทนโมเดิร์น อ่านง่าย รองรับตาราง Matrix และกลุ่มหมวดหมู่
│       └── app.js                  # Logic ตาราง Matrix, ตัวกรองหมวดหมู่, สรุป Diff และการกด Save/Update
├── .agents/skills/add-hub-skill/
│   └── SKILL.md                    # สกิลผู้ช่วยเจ้าของโปรเจค เวลาโยนลิงก์ GitHub มาสั่งเพิ่มสกิลใหม่เข้า catalog.json
└── tests/                          # Automated unit & integration tests (รันด้วย node --test)
```

*(หมายเหตุ: โฟลเดอร์ชั่วคราวตอนดาวน์โหลด เช่น `.cache/` จะอยู่ใน `os.tmpdir()` หรือถูกใส่ไว้ใน `.gitignore` ไม่ปะปนกับ Git)*

### 5.2 กติกาการตรวจจับ AI ในเครื่อง (Supported AI Agents Detection)

ระบบจะสแกนหาโฟลเดอร์หลักของแต่ละ AI ใน Home Directory ของผู้ใช้ (`C:\Users\<User>\`):

| `agentId` | ชื่อที่แสดงบน UI | เงื่อนไขว่าติดตั้งอยู่ในเครื่อง (Detect Path) | โฟลเดอร์ลงสกิล Global (`skillsDir`) | หมายเหตุพิเศษ |
|---|---|---|---|---|
| `antigravity` | **Antigravity / Gemini** | มี `~/.gemini/config` หรือ `~/.gemini` | `~/.gemini/config/skills` (ถ้ามี `~/.gemini/config`) มิฉะนั้น `~/.gemini/skills` | มี `pluginsDir`: `~/.gemini/config/plugins` สำหรับสกิลแบบแพ็ก Plugin |
| `claude` | **Claude Code** | มี `~/.claude` | `~/.claude/skills` | ตรวจเช็ค `~/.claude/plugins/installed_plugins.json` ร่วมด้วยตอนอ่านสถานะ |
| `codex` | **Codex** | มี `~/.codex` | `~/.codex/skills` | — |
| `cursor` | **Cursor** | มี `~/.cursor` | `~/.cursor/skills` | ไม่แตะ `~/.cursor/skills-cursor` ซึ่งเป็นสกิลระบบของ Cursor |
| `copilot` | **GitHub Copilot** | มี `~/.copilot` | `~/.copilot/skills` | — |
| `windsurf` | **Windsurf** | มี `~/.codeium/windsurf` | `~/.codeium/windsurf/skills` | — |
| `opencode` | **OpenCode** | มี `~/.config/opencode` | `~/.config/opencode/skills` | — |

- **กฎเหล็ก:**
  1. หาก `Detect Path` ของค่ายใดไม่มีอยู่ในเครื่องนั้น ระบบจะไม่ส่งค่ายนั้นขึ้นไปแสดงบนตาราง UI เลย
  2. **ไม่แสดงโฟลเดอร์กลาง `~/.agents/skills`** เป็นคอลัมน์บนหน้าเว็บ — แสดงเฉพาะชื่อโปรแกรม AI จริงๆ ตามตารางด้านบนเท่านั้น เพื่อให้ผู้ใช้เข้าใจง่ายและควบคุมแยกเป็นรายตัวชัดเจน

### 5.3 โครงสร้าง `catalog.json` และสกิลตั้งต้น 3 ตัวแรก

`catalog.json` แบ่งข้อมูลเป็น `categories` (กลุ่มหมวดหมู่สำหรับแสดงแถบคั่นในตาราง) และ `skills` โดยรองรับโครงสร้างต้นทางบน GitHub 3 รูปแบบ (`strategy`):

1. **`single`**: สกิลเดี่ยวที่ชี้ไปยังโฟลเดอร์ย่อย (หรือ root) ใน GitHub Repo ที่มี `SKILL.md`
2. **`per-agent`**: สกิลที่ผู้พัฒนาทำโฟลเดอร์แยกเฉพาะค่ายไว้ใน Repo (ระบุ `agentSubpaths` จับคู่ `agentId` กับ path ใน Repo พร้อม `defaultSubpath` สำรอง)
3. **`pack`**: แพ็กรวมหลายสกิลย่อยในโฟลเดอร์ (เช่น `skills/*`) โชว์บนหน้าเว็บเป็น **1 แถวเดียว**

**สกิลตั้งต้น 3 ตัวแรกใน `catalog.json`:**
- **หมวด `workflow` ("กระบวนการทำงาน & วิศวกรรมซอฟต์แวร์ / Core Engineering & Workflow")**
  1. **`superpowers`** (`https://github.com/obra/superpowers`, branch `main`, `strategy: "pack"`, `packSkillsDir: "skills"`)
     - บน `antigravity` (ถ้ามี `~/.gemini/config/plugins`): ติดตั้งเป็น Plugin โฟลเดอร์เดียวที่ `~/.gemini/config/plugins/superpowers` (พร้อมสร้าง `plugin.json` มาตรฐานหากต้นทางไม่มีไฟล์ `plugin.json` ที่ root)
     - บนค่ายอื่น: แตกโฟลเดอร์สกิลย่อยทั้งหมดใน `skills/*` ไปวางใน `<skillsDir>/<subSkillName>` และบันทึกชื่อโฟลเดอร์ย่อยทั้งหมดไว้ในไฟล์ manifest ของแอป
- **หมวด `ui-ux` ("ออกแบบ UI/UX & Frontend Design")**
  2. **`impeccable`** (`https://github.com/pbakaus/impeccable`, branch `main`, `strategy: "per-agent"`)
     - Mapping: `antigravity -> .gemini/skills/impeccable`, `claude -> .claude/skills/impeccable`, `cursor -> .cursor/skills/impeccable`, `copilot -> .github/skills/impeccable`, `opencode -> .opencode/skills/impeccable`, `defaultSubpath -> .agents/skills/impeccable`
  3. **`ui-ux-pro-max`** (`https://github.com/nextlevelbuilder/ui-ux-pro-max-skill`, branch `main`, `strategy: "pack"`, `packSkillsDir: ".claude/skills"`)
     - ลงครบชุดทั้งแพ็ก 7 สกิลใน Repo เดียวกัน (`ui-ux-pro-max`, `design-system`, `ui-styling`, `brand`, `design`, `slides`, `banner-design`) โดยรวบแสดงบนหน้าเว็บเป็น **1 แถวเดียวชื่อ `ui-ux-pro-max`** (เมื่อติ๊กออกจะถอนครบทั้ง 7 ตัวไม่ทิ้งขยะตกค้าง)
     - *(หมายเหตุ: ระบบยังคงรองรับ `strategy: "single"` ที่มี `subpath` สำหรับสกิลเดี่ยวตัวอื่นๆ ที่เจ้าของโปรเจคจะนำมาเพิ่มในอนาคต)*

- **[Builder's Call #1 — รายชื่อ `knownPackSkills` สำรองใน `catalog.json`]:** สำหรับสกิลประเภท `pack` ทุกตัว จะระบุอาร์เรย์ `knownPackSkills` (รายชื่อโฟลเดอร์สกิลย่อยทั้งหมดในแพ็ก) กำกับไว้ใน `catalog.json` คู่กับการบันทึก `installedPaths` จริงใน `.ai-skill-hub.json` ตอนติดตั้ง เพื่อให้กรณีที่ผู้ใช้เคยแตกไฟล์สกิลแพ็กนั้นลงเครื่องเองมาก่อนหน้า `ai-skill-hub` แล้วมากดติ๊กออก (แม้ขณะออฟไลน์) ระบบก็ยังรู้รายชื่อสกิลย่อยครบทุกตัวและตามลบได้สะอาด 100% โดยไม่เสี่ยงลบสกิลอื่นของผู้ใช้

### 5.4 การอ่านสถานะ การติดตั้ง การปรับ Frontmatter และการถอนการติดตั้ง

#### 1) ไฟล์บันทึกสถานะของระบบ (`.ai-skill-hub.json`)
ใน `<skillsDir>` ของแต่ละ AI จะมีไฟล์เล็กๆ ชื่อ `.ai-skill-hub.json` เก็บประวัติเฉพาะสกิลที่ติดตั้งผ่าน `ai-skill-hub`:
```json
{
  "version": 1,
  "managed": {
    "superpowers": {
      "installedAt": "2026-12-16T16:30:00.000Z",
      "commitSha": "522986dabe...",
      "installedPaths": ["C:\\Users\\...\\.codex\\skills\\brainstorming", "..."]
    }
  }
}
```

#### 2) การตรวจว่าสกิล "ติดตั้งอยู่แล้วหรือไม่" (รวมสกิลที่ผู้ใช้เคยลงไว้เองก่อนใช้แอป)
- **กรณี `single` และ `per-agent` (เช่น `impeccable`):**
  ถือว่า **ติดตั้งแล้ว (`checked = true`)** หากตรวจพบไฟล์ `<skillsDir>/<skillId>/SKILL.md` อยู่จริงบนดิสก์ (ต่อให้ผู้ใช้เคยลงเองมาก่อน ไม่ได้ผ่านแอปนี้ ก็จะขึ้นติ๊กถูกให้ตรงความจริง) หรือตรวจพบในระบบ External Marketplace ของค่ายนั้น
- **กรณี `pack` (เช่น `superpowers`, `ui-ux-pro-max`):**
  ถือว่า **ติดตั้งแล้ว (`checked = true`)** หากเข้าเงื่อนไขข้อใดข้อหนึ่ง:
  - มีบันทึกใน `.ai-skill-hub.json` และโฟลเดอร์ที่บันทึกไว้ยังอยู่บนดิสก์
  - บน `antigravity`: มีโฟลเดอร์ `~/.gemini/config/plugins/<skillId>` อยู่จริง
  - มีโฟลเดอร์สกิลย่อยหลักของแพ็กนั้น (ระบุผ่าน `detectMarkerSkills` ใน `catalog.json` เช่น `["using-superpowers", "brainstorming"]` หรือ `["ui-ux-pro-max"]`) อยู่ใน `<skillsDir>`
  - ตรวจพบในระบบ External Marketplace ของค่ายนั้น

- **[Builder's Call #2 — การจัดการสกิลที่ลงไว้ผ่าน External Marketplace ของตัว AI เองอย่างปลอดภัย]:**
  ระบบจะตรวจเช็ค `~/.claude/plugins/installed_plugins.json` (สำหรับ Claude Code) และ `~/.codex/plugins/cache/` (สำหรับ Codex) กับสกิล **ทุกประเภท** ใน `catalog.json` (`single`, `per-agent`, `pack`) หากสกิลนั้นถูกติดตั้งไว้ผ่านระบบ Marketplace ภายในของตัว AI เอง (และไม่ได้อยู่ใน `<skillsDir>`):
  - หน้าเว็บจะแสดงเครื่องหมายติ๊กถูกพร้อมป้ายกำกับ **`Marketplace เดิม`** (Read-only badge) เพื่อให้ผู้ใช้เห็นตามความจริงว่า AI ตัวนี้มีสกิลนี้อยู่แล้ว
  - ระบบจะ **ไม่เข้าไปแก้ไฟล์ฐานข้อมูลภายใน** (`installed_plugins.json` / `settings.json` / `cache`) ของ Claude หรือ Codex โดยตรงเพื่อป้องกันระบบ Plugin ของตัว AI พัง แต่เมื่อเอาเมาส์ชี้หรือคลิกจะมีข้อความแนะนำคำสั่งถอนผ่านตัว AI นั้น (เช่น `/plugin uninstall ...`) หากผู้ใช้ต้องการเปลี่ยนมาให้ `ai-skill-hub` จัดการแทน

#### 3) การดึงไฟล์เวอร์ชันล่าสุดจาก GitHub (Always-Latest Fetch)
- เมื่อกด Save เพื่อติดตั้งสกิลใหม่ (หรือกดปุ่ม Update):
  - **วิธีหลัก:** รัน `git clone --depth 1 --branch <branch> <repoUrl> <tempDir>` เพื่อดึงไฟล์ล่าสุดและอ่าน `HEAD` commit SHA (หากในการกด Save ครั้งเดียวกันผู้ใช้ติ๊กสกิลเดียวกันลง 4 ค่าย ระบบจะโหลดลง `tempDir` แค่ **ครั้งเดียว** แล้วแจกจ่ายให้ครบทั้ง 4 ค่าย)
  - **วิธีสำรอง (หากเครื่องใหม่ยังไม่ได้ลงโปรแกรม `git`):** ดาวน์โหลดไฟล์ ZIP ล่าสุดผ่าน HTTPS จาก `https://codeload.github.com/<owner>/<repo>/zip/refs/heads/<branch>` แล้วแตกไฟล์ด้วย `tar.exe -xf` (ที่มีติดมากับ Windows 10/11 ทุกเครื่อง)
- **การปรับ Frontmatter อัตโนมัติ (Compatibility Normalizer):**
  ทุกไฟล์ `SKILL.md` ที่ก๊อปปี้ไปลง ระบบจะตรวจสอบ YAML Frontmatter หากไม่มี `name` หรือ `name` ไม่ตรงชื่อโฟลเดอร์ หรือไม่มี `description` ระบบจะเติม/ปรับให้ถูกต้องอัตโนมัติ เพื่อให้ Antigravity และทุกค่ายโหลดสกิลขึ้น 100%
- **Atomic Install:** ก๊อปปี้เข้าโฟลเดอร์ชั่วคราวข้างเคียงก่อน เมื่อครบสมบูรณ์จึงสลับทับโฟลเดอร์เป้าหมาย หากขั้นใดล้มเหลวจะ Rollback ไม่ทิ้งซากไฟล์พังไว้

#### 4) การถอนการติดตั้ง (เมื่อติ๊กออกแล้วกด Save)
- ลบเฉพาะโฟลเดอร์ของสกิลนั้น (หรือรายการ `installedPaths` / `packSkills` ทั้งหมดของแพ็กนั้น) ในค่าย AI ที่ถูกติ๊กออก พร้อมลบ entry ออกจาก `.ai-skill-hub.json`
- ห้ามลบโฟลเดอร์อื่นใน `<skillsDir>` โดยเด็ดขาด

#### 5) การเช็คและอัปเดตเวอร์ชันล่าสุดสำหรับสกิลที่ลงไปแล้ว
- บนหน้าเว็บมีปุ่ม **"เช็คอัปเดตล่าสุด (Check Updates)"** ซึ่งจะเรียก `git ls-remote <repoUrl> refs/heads/<branch>` (หรือ GitHub API สำรอง) เทียบ `remoteSha` กับ `commitSha` ใน `.ai-skill-hub.json`
- หากมีเวอร์ชันใหม่ (หรือเป็นสกิลเดิมในเครื่องที่ยังไม่เคยบันทึก `commitSha`) จะมีปุ่ม **"อัปเดตล่าสุด"** ให้กดดึงเวอร์ชันล่าสุดจาก GitHub มาลงทับเฉพาะค่าย AI ที่ติ๊กใช้อยู่ได้ทันที

### 5.5 ประสบการณ์หน้าเว็บ (Local Web Dashboard UX)

1. **ส่วนหัว (Header):**
   - ชื่อแอป `AI Skill Hub` พร้อมแสดงจำนวน AI ที่ตรวจพบในเครื่อง
   - ช่องค้นหาชื่อสกิล + ปุ่มกรองตามหมวดหมู่ (Category Pills) + ปุ่ม `เช็คอัปเดตจาก GitHub` + ปุ่ม `รีเฟรชสถานะในเครื่อง`
2. **ตาราง Matrix แบ่งกลุ่มหมวดหมู่ (Categorized Matrix Table):**
   - **หัวคอลัมน์:** รายชื่อ AI ที่ตรวจเจอในเครื่อง (พร้อมปุ่มติ๊กเลือก/ยกเลิกทั้งคอลัมน์)
   - **แถบคั่นหมวดหมู่ (Category Group Header):** แสดงชื่อหมวดชัดเจน พับ/กางหมวดได้ และมีปุ่มลัดติ๊กเลือกทั้งหมวดได้
   - **แถวสกิล:** แสดงชื่อสกิล คำอธิบายสั้นๆ ลิงก์ไปดู GitHub ต้นทาง ป้ายบอกประเภท (เช่น `Pack • 15 skills`), ปุ่ม `อัปเดต` (ถ้าลงไว้แล้ว), ปุ่มลัด `ติ๊กทุก AI` ในแถวนั้น และช่อง Checkbox ประจำแต่ละค่าย AI
3. **แถบสรุปการเปลี่ยนแปลงด้านล่าง (Sticky Diff & Save Bar):**
   - จะเด้งขึ้นมาเมื่อมีการแก้ติ๊กต่างจากสถานะจริงในเครื่อง เช่น:
     `รอการบันทึก: ติดตั้งเพิ่ม 2 รายการ | ถอนการติดตั้ง 1 รายการ` พร้อมปุ่ม `[คืนค่าเดิม]` และ `[บันทึก (Save)]`
   - เมื่อกด **บันทึก (Save)** จะแสดงหน้าต่างยืนยันสรุปรายการที่จะติดตั้งเพิ่มและที่จะลบออกอย่างชัดเจน พอกดยืนยันจะแสดงสถานะความคืบหน้า (เช่น *"กำลังดึงเวอร์ชันล่าสุดของ impeccable จาก GitHub..."*) จนเสร็จสมบูรณ์

### 5.6 วิธีเพิ่มสกิลใหม่เข้าโปรเจคในอนาคต (Curator Workflow)

สร้าง Project Skill ไว้ในโปรเจคที่ `.agents/skills/add-hub-skill/SKILL.md` (เพื่อให้ทั้ง Antigravity, Codex, Cursor และ AI ที่อ่าน `.agents/skills` มองเห็นอัตโนมัติเมื่อเปิดโฟลเดอร์ `ai-skill-hub`):
- เมื่อเจ้าของโปรเจคเอาลิงก์ GitHub มาสั่ง เช่น *"เพิ่มลิงก์นี้เข้าโปรเจคให้หน่อย https://github.com/..."*
- AI จะตรวจสอบโครงสร้างไฟล์ใน GitHub Repo นั้นว่าเป็น `single`, `per-agent` หรือ `pack` เลือกหมวดหมู่ใน `catalog.json` (หรือสร้างหมวดใหม่ตามสั่ง) เขียนข้อมูลลง `catalog.json` และรันเทสต์เช็คความถูกต้องของ `catalog.json` ให้ทันที
- เจ้าของโปรเจคเพียงแค่ `git commit` และ `git push` ขึ้น GitHub คนที่ Clone หรือ `git pull` ไปก็จะเห็นสกิลใหม่โผล่ในหมวดนั้นทันที

---

## 6. สิ่งที่ปล่อยให้ผู้พัฒนาตัดสินใจรายละเอียดเองได้ (Left to the Builder)

- พอร์ตเริ่มต้นของ Local Server (เช่น `3456` และหากพอร์ตไม่ว่างให้สุ่มพอร์ตว่างอัตโนมัติแล้วส่ง URL ที่ถูกต้องให้ Browser เปิด)
- รายละเอียดโทนสี ฟอนต์ ไอคอน และ Animation บนหน้าเว็บ (ขอให้อ่านง่าย สวยทันสมัย แยกสีสถานะ ติดตั้งใหม่ / ถอนออก / มีอัปเดต ชัดเจน)
- การแบ่งฟังก์ชันย่อยภายใน `src/` และการจำลอง Mock filesystem สำหรับชุดเทสต์อัตโนมัติ (`node --test`)
