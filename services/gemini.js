import { GoogleGenAI } from "https://esm.sh/@google/genai";

let ai = null;

export const initGemini = (apiKey) => {
  if (!apiKey) return false;
  try {
    ai = new GoogleGenAI({ apiKey });
    return true;
  } catch (e) {
    console.error("Gemini Init Error:", e);
    return false;
  }
};

export const randomScene = async () => {
  if (!ai) throw new Error("Gemini 未初始化");
  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: `Generate ONE unique, cinematic scene description for an anime character to be placed in.

Examples of good scenes:
- Rooftop of a tall building at golden hour, overlooking a sprawling city skyline, warm sunset light
- Abandoned train station platform at dusk, orange clouds, scattered autumn leaves
- Quiet countryside road with power lines, dramatic cumulus clouds, birds flying
- Rain-soaked neon-lit alleyway at night, puddle reflections, steam from vents
- Snow-covered shrine steps in early morning, soft blue light, breath visible in cold air
- Sunflower field at sunset, warm golden backlighting, gentle breeze
- School classroom at late afternoon, golden sunlight through windows, dust particles in air
- Convenience store parking lot at 2AM, fluorescent light, light rain

Output ONLY the scene description in one line, no markdown, no explanations. Be specific about time of day and lighting.`,
  });
  return response.text.trim();
};

export const autoGeneratePrompt = async (character, series, tags, scene, hasReferenceImage) => {
  if (!ai) throw new Error("Gemini 未初始化");

  const refNote = hasReferenceImage
    ? "A reference image of the character will be provided. Match the character's appearance, outfit, and art style from that image exactly."
    : "Generate the character's appearance based on their canonical design.";

  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: `You are an expert prompt engineer for cinematic anime-in-real-world illustrations.

Generate a detailed prompt for this image:
- Anime Character: ${character} from ${series}
- Scene: ${scene || "any cinematic scene"}
- Style Tags: ${tags.join(", ")}
${refNote}

KEY REQUIREMENTS for the prompt:
1. The anime character keeps their 2D art style (cel-shading, lineart, anime eyes) but is FULLY INTEGRATED into a realistic scene
2. The scene's lighting MUST affect the character: rim lighting, backlighting, ambient color, cast shadows
3. The character should feel like they EXIST in this space, not pasted on top
4. Cinematic composition inspired by Makoto Shinkai films, Blue Archive cinematics, or anime movie key visuals
5. Atmospheric mood: the character and scene share the same color temperature, depth, and atmosphere
6. Character's clothes and hair react to the environment (wind, rain, snow, etc.)

Output ONLY the raw prompt text, no markdown, no explanations.`,
  });

  return response.text.trim();
};

export const generateImage = async (userPrompt, scene, characterImageBase64) => {
  if (!ai) throw new Error("Gemini 未初始化");

  const sceneContext = scene ? `\nSCENE SETTING: ${scene}` : "";

  const systemPrompt = `TASK: Generate a cinematic illustration of an anime character integrated into a real-world scene.

ASPECT RATIO: 16:9 widescreen. Mandatory.
${sceneContext}

IMAGE QUALITY (TOP PRIORITY):
- Ultra high resolution, extremely sharp and crisp. Every line and detail must be clean.
- NO blur, NO soft focus, NO smearing, NO muddy lighting. The image must feel crystal clear.
- Clean, transparent, airy visual quality (通透感) — light should feel like it passes through the air.
- Bright, clear color palette. Colors should be vivid but not over-saturated.
- Avoid heavy post-processing effects like excessive bloom, lens flare, or gaussian blur.

${characterImageBase64 ? `ART STYLE CONSISTENCY (CRITICAL):
- A reference image of the character is attached.
- You MUST match the character's art style EXACTLY: same lineart thickness, same cel-shading style, same color rendering approach, same level of detail.
- Match the character's face proportions, eye style, hair rendering, clothing details precisely from the reference.
- The generated character should look like they came from the SAME artist / SAME anime as the reference.
- DO NOT change the art style. DO NOT simplify or add extra detail beyond what the reference shows.` : `ART STYLE:
- Draw the character in their canonical anime design with clean, professional-quality anime art style.
- Clean thin lineart, precise cel-shading with clear light/shadow boundaries (not gradient-blurred).`}

SCENE & LIGHTING:
- The background should be photorealistic or highly detailed semi-realistic.
- Lighting must be CLEAN and DIRECTIONAL — clear light source, crisp shadows, no muddy ambient.
- The scene's light naturally touches the character: rim light on edges, ambient color reflection on skin/clothes, ground shadow.
- Keep lighting subtle and natural — do NOT over-dramatize with heavy glow or fog.
- The air between the camera and subject should feel clear and transparent, not hazy.

CHARACTER INTEGRATION:
- The character keeps their anime art style while naturally existing in the scene.
- Light interactions should be clean and precise: sharp rim lights, clear cast shadows, subtle color bounce from environment.
- Clothes and hair react to the environment: wind direction, weather conditions.
- The character stands on the ground plane naturally with proper perspective.

COMPOSITION:
- Cinematic framing: rule of thirds, clear depth layers, clean background separation.
- The character should be the clear focal point with the scene supporting them.
- Environmental elements can frame or overlap the character naturally (power lines, railings, foliage).

WHAT TO AVOID:
- NO blurry or smeared lighting. Shadows must have clean edges.
- NO flat, sticker-like character that ignores the scene lighting.
- NO heavy atmospheric haze that makes the image look foggy or unclear.
- NO over-processed look. Keep it clean, sharp, and transparent.
- NO inconsistent art style between reference and output.`;

  const fullPrompt = systemPrompt + "\n\n[User Scene Request]\n" + userPrompt;

  try {
    const parts = [];

    if (characterImageBase64) {
      const base64Data = characterImageBase64.replace(/^data:image\/\w+;base64,/, "");
      parts.push({ inlineData: { mimeType: "image/jpeg", data: base64Data } });
      parts.push({ text: "This is the reference image of the anime character. Match their appearance and art style exactly, then place them into the described scene with proper lighting integration.\n\n" + fullPrompt });
    } else {
      parts.push({ text: fullPrompt });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-image-preview",
      contents: [{ role: "user", parts }],
      config: {
        responseModalities: ["TEXT", "IMAGE"],
      },
    });

    if (response.candidates && response.candidates[0]) {
      const responseParts = response.candidates[0].content.parts;
      for (const part of responseParts) {
        if (part.inlineData) {
          return {
            type: "image",
            mimeType: part.inlineData.mimeType,
            data: part.inlineData.data,
          };
        }
      }
      const textParts = responseParts.filter(p => p.text).map(p => p.text).join("\n");
      return { type: "text", data: textParts || "API 未返回图像数据" };
    }

    return { type: "text", data: "API 返回为空" };
  } catch (e) {
    console.error("Image Gen Error:", e);
    throw e;
  }
};
