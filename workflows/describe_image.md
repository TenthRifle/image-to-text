# Workflow: Describe an Image with Groq

## Objective
Generate a detailed text description of any image using Groq's vision capability (Llama 4 Scout). Two interfaces are available: a web UI for manual use and a CLI tool for automation/batch processing.

---

## Required .env Variables

| Variable      | Where to get it                     | Used by        |
|---------------|-------------------------------------|----------------|
| GROQ_API_KEY  | https://console.groq.com → API Keys | CLI tool + web |

- CLI tool: add to `.env` in the project root
- Web app: add to `apps/image-describer/.env.local`

---

## Option A: Web UI

### Step 1 — Install and start the app
```bash
cd apps/image-describer
npm install
npm run dev
```
Open http://localhost:3000 in your browser.

### Step 2 — Upload and describe
1. Drag and drop an image onto the upload zone, or click to browse
2. Optionally edit the prompt (default: "Describe this image in detail.")
3. Click **Describe Image**
4. The description appears below the image

### Supported formats
JPEG, PNG, GIF, WEBP — maximum 5 MB

---

## Option B: CLI Tool

### Step 1 — Install Python dependencies (first time only)
```bash
pip install -r requirements.txt
```

### Step 2 — Run the tool
```bash
# Basic usage (default prompt)
python tools/describe_image.py --image path/to/photo.jpg

# Custom prompt
python tools/describe_image.py --image photo.png --prompt "What text appears in this image?"

# Custom output path
python tools/describe_image.py --image photo.webp --output .tmp/my_result.json
```

### Output
A JSON file is saved to `.tmp/` and the description is printed to stdout.

**JSON schema:**
| Field        | Type   | Description                                  |
|--------------|--------|----------------------------------------------|
| image_path   | string | Absolute path to the source image            |
| prompt       | string | The prompt sent to the model                 |
| description  | string | Groq's full text description                 |
| model        | string | Model ID used                                |
| timestamp    | string | ISO 8601 timestamp                           |

---

## Batch Use (CLI only)
The CLI tool processes one image per invocation. To describe a folder of images:

```bash
# Bash / macOS / Linux
for f in images/*.jpg; do
    python tools/describe_image.py --image "$f"
done

# Windows PowerShell
Get-ChildItem images\*.jpg | ForEach-Object {
    python tools/describe_image.py --image $_.FullName
}
```

Each image gets its own timestamped JSON file in `.tmp/`.

---

## Useful Prompts

| Goal                          | Prompt                                              |
|-------------------------------|-----------------------------------------------------|
| General description           | "Describe this image in detail." (default)          |
| Extract visible text          | "What text is visible in this image?"               |
| List objects                  | "List all objects visible in this image."           |
| Scene analysis                | "Describe the setting, mood, and composition."      |
| Technical diagram             | "Explain what this diagram shows."                  |
| Receipt / document            | "Extract and list all information in this document."|

---

## Edge Cases

**File not found (CLI)**
Run from the project root. Relative paths are resolved from where you invoke the script:
```bash
# From the project root:
python tools/describe_image.py --image photos/shot.jpg
```

**Unsupported format (.bmp, .heic, .tiff, etc.)**
Convert to JPEG or PNG first. On macOS: `sips -s format jpeg source.heic --out output.jpg`

**Image too large**
- CLI: prints a warning if over ~3.75 MB, then attempts the call anyway. If it fails, compress the image first.
- Web: rejects files over 5 MB with a clear error message.

**Missing or invalid GROQ_API_KEY**
- CLI: exits with an error and a link to get a key.
- Web: returns a 500 error. Add the key to `apps/image-describer/.env.local` and restart the dev server.

**Rate limit error**
Wait 60 seconds and retry. Check usage at https://console.groq.com/usage.

**Description too short**
The default `max_tokens` is 1024. For very detailed output, increase it in:
- CLI: `tools/describe_image.py` line ~80 (`max_tokens=1024`)
- Web: `apps/image-describer/app/api/describe/route.ts` line ~50 (`max_tokens: 1024`)

---

## Tools Used
1. `tools/describe_image.py` — CLI tool: validates image, calls Groq API, saves JSON to `.tmp/`
2. `apps/image-describer/` — Next.js web app with drag-and-drop UI and `/api/describe` route
