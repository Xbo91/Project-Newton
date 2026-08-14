const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 18790;
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const MODEL_NAME = process.env.NVIDIA_VISION_MODEL || 'meta/llama-3.2-11b-vision-instruct';

// Allow large payloads for base64 screenshots
app.use(cors());
app.use(express.json({ limit: '15mb' }));

let openai = null;
if (NVIDIA_API_KEY) {
  openai = new OpenAI({
    apiKey: NVIDIA_API_KEY,
    baseURL: 'https://integrate.api.nvidia.com/v1',
  });
}

// 4 Spatial Screen Quadrants (X, Y offsets)
const SPATIAL_ZONES = [
  { x: 180, y: 160 }, // Zone 0: Top-Left
  { x: 820, y: 160 }, // Zone 1: Top-Right
  { x: 180, y: 400 }, // Zone 2: Mid-Left
  { x: 820, y: 400 }, // Zone 3: Mid-Right
];

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    gateway: 'OpenClaw Agent Daemon',
    model: MODEL_NAME,
    apiKeyConfigured: !!NVIDIA_API_KEY,
    timestamp: new Date().toISOString(),
  });
});

app.post('/v1/tutor/command', async (req, res) => {
  const { command, imageBase64, zoneIndex = 0 } = req.body;

  if (!command && !imageBase64) {
    return res.status(400).json({ error: 'Command text or image is required' });
  }

  const currentOffset = SPATIAL_ZONES[zoneIndex % 4];
  const startX = currentOffset.x;
  const startY = currentOffset.y;

  // Rich Shape & Geometry System Prompt
  const systemPrompt = `You are OpenClaw AI Tutor. Analyze the prompt & screenshot and return ONLY valid JSON in under 450 tokens.

GEOMETRY & DRAWING INSTRUCTIONS:
- You can draw ANY shape requested: triangles, rectangles, circles, lines, arrows, highlights, text.
- CALCULATE DYNAMIC SHAPE SIZES based on user input or screen objects (do NOT hardcode fixed sizes!):
  - Rectangles: calculate width & height proportional to given dimensions (e.g. if length=7m, width=8m, use width:210, height:240).
  - Triangles: calculate 3 vertices (x, y), (x2, y2), (x3, y3) to form a clear triangle!
  - Circles: calculate radius (e.g. radius: 40 to 90).
  - Highlights: width & height matching text length or target area.

AVAILABLE ACTION TYPES & SCHEMAS:
1. Rectangle: {"type":"rectangle","x":${startX},"y":${startY},"width":w,"height":h,"color":"#10b981"}
2. Triangle: {"type":"triangle","x":${startX},"y":${startY + 150},"x2":${startX + 100},"y2":${startY + 30},"x3":${startX + 200},"y3":${startY + 150},"color":"#a855f7"}
3. Circle: {"type":"circle","x":${startX + 60},"y":${startY + 60},"radius":r,"color":"#38bdf8"}
4. Highlight: {"type":"highlight","x":${startX - 10},"y":${startY - 15},"width":w,"height":h,"color":"rgba(56,189,248,0.25)"}
5. Arrow / Line: {"type":"arrow","x":x1,"y":y1,"x2":x2,"y2":y2,"color":"#a855f7"}
6. Text: {"type":"text","content":"label / formula / answer","x":x,"y":y,"color":"#ffffff"}

ALWAYS generate the specific shape requested by the user (triangle, rectangle, circle, etc.) with custom dynamic dimensions!

FORMAT (STRICT JSON ONLY, NO MARKDOWN):
{"reasoning":"brief explanation","response":"step solution","actions":[{"type":"triangle",...},{"type":"text",...}]}`;

  try {
    if (!openai) {
      throw new Error('NVIDIA API Key not configured in .env');
    }

    const userContent = [];

    if (imageBase64) {
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      userContent.push({
        type: 'image_url',
        image_url: { url: `data:image/jpeg;base64,${cleanBase64}` },
      });
    }

    userContent.push({
      type: 'text',
      text: command ? `User: "${command}". Draw the exact requested shape & solution.` : 'Draw visual shape and step-by-step solution.',
    });

    const startTime = Date.now();
    console.log(`[Fast Gateway] Query: "${command}" | Screen: ${!!imageBase64} | Model: ${MODEL_NAME}`);

    const completion = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      temperature: 0.1,
      max_tokens: 450,
    });

    const duration = Date.now() - startTime;
    const rawContent = completion.choices[0]?.message?.content?.trim() || '';
    console.log(`[Fast Gateway] Completed in ${duration}ms (${rawContent.length} chars)`);

    // Clean code fences if present
    let cleaned = rawContent
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsedResult;
    try {
      parsedResult = JSON.parse(cleaned);
    } catch {
      const jsonMatch = rawContent.match(/\{[\s\S]*"actions"\s*:\s*\[[\s\S]*\][\s\S]*\}/);
      if (jsonMatch) {
        try { parsedResult = JSON.parse(jsonMatch[0]); } catch { parsedResult = null; }
      }

      if (!parsedResult) {
        const actionMatches = rawContent.match(/\{\s*"type"\s*:\s*"[^"]+"\s*[,}][^}]*\}/g);
        const actions = [];
        if (actionMatches) {
          for (const m of actionMatches) {
            try { actions.push(JSON.parse(m)); } catch { /* skip */ }
          }
        }

        parsedResult = {
          reasoning: `Analyzed in ${duration}ms.`,
          response: rawContent.replace(/\{[^}]+\}/g, '').trim().substring(0, 300) || 'Solution generated.',
          actions: actions.length > 0 ? actions : [
            { type: 'highlight', x: startX - 10, y: startY - 20, width: 280, height: 40, color: 'rgba(56,189,248,0.25)' },
            { type: 'text', content: rawContent.substring(0, 80) || 'Solution ready.', x: startX, y: startY, color: '#38bdf8' }
          ]
        };
      }
    }

    return res.json({
      status: 'success',
      reasoning: parsedResult.reasoning || `Solved in ${duration}ms`,
      response: parsedResult.response || rawContent,
      actions: parsedResult.actions || [],
    });

  } catch (error) {
    console.error('[Fast Gateway] Error:', error.message);
    return res.status(500).json({
      status: 'error',
      error: error.message,
      reasoning: 'Error communicating with AI model.',
      response: `Error: ${error.message}`,
      actions: [],
    });
  }
});

const server = app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`🚀 OpenClaw Fast Gateway Daemon active on port ${PORT}`);
  console.log(`👁️  Vision Model: ${MODEL_NAME}`);
  console.log(`📐 Dynamic Shapes Enabled: Triangles, Rectangles, Circles`);
  console.log(`==================================================`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.warn(`[OpenClaw Gateway] Port ${PORT} already active. Connecting to existing daemon.`);
  } else {
    console.error('[OpenClaw Gateway] Server error:', err);
  }
});
