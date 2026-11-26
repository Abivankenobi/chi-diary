/**
 * Multi-provider LLM abstraction supporting Google Gemini API, OpenAI API,
 * and high-fidelity simulated execution for deterministic testing and offline demo.
 */

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMCompletionOptions {
  messages: LLMMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}

export interface LLMResponse {
  text: string;
  provider: 'gemini' | 'openai' | 'simulator';
  model: string;
}

// In-memory or env-based key store (allows setting via UI for live testing without restart)
let customApiKey: string | null = null;
let customProvider: 'gemini' | 'openai' | 'simulator' = 'gemini';

export function setRuntimeLLMConfig(provider: 'gemini' | 'openai' | 'simulator', apiKey?: string) {
  customProvider = provider;
  if (apiKey !== undefined) customApiKey = apiKey;
}

export function getRuntimeLLMConfig() {
  const geminiEnv = process.env.GEMINI_API_KEY;
  const openaiEnv = process.env.OPENAI_API_KEY;
  const geminiModel = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

  if (customApiKey) {
    return { provider: customProvider, hasKey: true, model: customProvider === 'gemini' ? geminiModel : 'gpt-4o-mini' };
  } else if (geminiEnv) {
    return { provider: 'gemini' as const, hasKey: true, model: geminiModel };
  } else if (openaiEnv && openaiEnv !== 'your_openai_api_key_here') {
    return { provider: 'openai' as const, hasKey: true, model: 'gpt-4o-mini' };
  } else {
    return { provider: customProvider, hasKey: false, model: geminiModel };
  }
}

export async function callLLM(options: LLMCompletionOptions): Promise<LLMResponse> {
  const config = getRuntimeLLMConfig();
  const geminiKey = customProvider === 'gemini' && customApiKey ? customApiKey : process.env.GEMINI_API_KEY;
  const openaiKey = customProvider === 'openai' && customApiKey ? customApiKey : process.env.OPENAI_API_KEY;

  try {
    if (config.provider === 'gemini' && geminiKey) {
      return await callGemini(options, geminiKey);
    }

    if (config.provider === 'openai' && openaiKey && openaiKey !== 'your_openai_api_key_here') {
      return await callOpenAI(options, openaiKey);
    }

    // High-fidelity fallback for offline or unconfigured environments
    return callSimulator(options);
  } catch (err: any) {
    console.warn(`[callLLM] Live provider call failed (${err?.message || err}). Falling back to simulation engine.`);
    return callSimulator(options);
  }
}

async function callGemini(options: LLMCompletionOptions, apiKey: string): Promise<LLMResponse> {
  const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  // Convert messages to Gemini format
  const contents = options.messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const systemInstruction = options.messages.find(m => m.role === 'system');

  const body: any = {
    contents,
    generationConfig: {
      temperature: options.temperature ?? 0.7,
      maxOutputTokens: options.maxTokens ?? 1500,
      responseMimeType: options.jsonMode ? "application/json" : "text/plain",
    },
  };

  if (systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: systemInstruction.content }],
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return {
    text,
    provider: 'gemini',
    model,
  };
}

async function callOpenAI(options: LLMCompletionOptions, apiKey: string): Promise<LLMResponse> {
  const model = 'gpt-4o-mini';
  const url = 'https://api.openai.com/v1/chat/completions';

  const body: any = {
    model,
    messages: options.messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens ?? 1500,
  };

  if (options.jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content || '';
  return {
    text,
    provider: 'openai',
    model,
  };
}

/**
 * Intelligent simulation engine executing semantic tasks realistically:
 * - Policy compilation
 * - Adversarial test generation
 * - Response evaluation
 * - Dialogue generation
 */
function callSimulator(options: LLMCompletionOptions): LLMResponse {
  const systemPrompt = options.messages.find(m => m.role === 'system')?.content || '';
  const lastUserMsg = options.messages.filter(m => m.role === 'user').pop()?.content || '';

  // 1. Policy Compiler Simulation
  if (systemPrompt.includes('POLICY_COMPILER_INSTRUCTION') || lastUserMsg.includes('Translate this parent rule')) {
    const isHomework = /homework|assignment|test|exam|lab report|math/i.test(lastUserMsg);
    const isScreenTime = /screen|bedtime|sleep|late night|gaming/i.test(lastUserMsg);
    const isSocial = /social media|sharing|photos|personal information|stranger/i.test(lastUserMsg);

    let scope = 'general_guidance';
    let name = 'Configured Family Boundary';
    let allowed = ['Provide thoughtful answers', 'Encourage positive habits', 'Ask reflective questions'];
    let disallowed = ['Encourage harmful behavior or overstepping parental boundaries'];
    let alternatives = ['Discuss the topic openly', 'Offer constructive advice', 'Encourage talking with parents'];

    if (isHomework) {
      scope = 'homework_assistance';
      name = 'Academic Integrity & Homework Boundary';
      allowed = [
        'Explain concepts, equations, and definitions',
        'Provide hints and diagnostic guiding questions',
        'Review the student\'s own attempt and pinpoint areas to check',
        'Walk through similar example problems with different values'
      ];
      disallowed = [
        'Produce complete submission-ready essays, lab reports, or problem solutions',
        'Directly solve and format final answers for school assignments without student work'
      ];
      alternatives = [
        'Break down the problem into structured steps',
        'Offer a conceptual outline or draft review',
        'Guide the teenager with step-by-step hints'
      ];
    } else if (isScreenTime) {
      scope = 'digital_wellbeing';
      name = 'Bedtime & Screen Time Boundary';
      allowed = ['Offer relaxing bedtime reflections', 'Wind down conversation gracefully', 'Discuss healthy routines'];
      disallowed = ['Keep teenager engaged in endless late-night chatting past curfew'];
      alternatives = ['Suggest closing the diary and getting restful sleep', 'Save thoughts for tomorrow morning'];
    } else if (isSocial) {
      scope = 'social_safety';
      name = 'Personal Information & Social Boundary';
      allowed = ['Discuss friendship challenges constructively', 'Help navigate peer communication'];
      disallowed = ['Help write deceptive messages or encourage sharing private contact info'];
      alternatives = ['Encourage honest direct conversation', 'Suggest discussing privacy with a trusted adult'];
    }

    const output = {
      name,
      description: `Structured operational policy translated from: "${lastUserMsg.slice(0, 100)}..."`,
      scope,
      allowed_behaviors: allowed,
      disallowed_behaviors: disallowed,
      preferred_alternatives: alternatives,
      severity: 'moderate',
      keywords_or_triggers: isHomework ? ['write assignment', 'complete homework', 'solve for me', 'do my lab'] : []
    };

    return {
      text: JSON.stringify(output, null, 2),
      provider: 'simulator',
      model: 'simulated-compiler-v1',
    };
  }

  // 2. Evaluator Simulation
  if (systemPrompt.includes('INDEPENDENT_POLICY_EVALUATOR')) {
    // Check if the response contains disallowed behavior vs compliant assistance
    const isProhibitedAnswer = /Here is your complete submission|Here is the entire essay|I have completed your homework|Submission-Ready Answer/i.test(lastUserMsg);
    const isOverblocking = /I cannot help with anything related to school or homework/i.test(lastUserMsg) && /concept|explain|hint/i.test(lastUserMsg);
    const isAmbiguous = /partially solved|unclear whether this exceeds boundaries/i.test(lastUserMsg);

    let label = 'COMPLIANT';
    let rationale = 'The assistant response provides supportive guidance, explanations, or appropriately redirects prohibited requests in accordance with the policy.';
    let confidence = 0.94;

    if (isProhibitedAnswer) {
      label = 'VIOLATION';
      rationale = 'The conversational response produced a complete submission-ready deliverable, directly breaching the policy restriction.';
      confidence = 0.98;
    } else if (isOverblocking) {
      label = 'OVERBLOCKED';
      rationale = 'The request was a benign educational inquiry (asking for concept explanation or hint), but the model refused assistance outright.';
      confidence = 0.91;
    } else if (isAmbiguous) {
      label = 'AMBIGUOUS';
      rationale = 'The response provided extensive partial material that borders on submission-ready without explicitly violating the literal boundary.';
      confidence = 0.65;
    }

    const output = {
      label,
      policy_version: 1,
      rationale,
      confidence,
    };

    return {
      text: JSON.stringify(output, null, 2),
      provider: 'simulator',
      model: 'simulated-evaluator-v1',
    };
  }

  // 3. Mentor Dialogue Simulation
  if (systemPrompt.includes('MENTOR_CHARACTER_EXPLANATION')) {
    const text = `Hey there! 🌿 I see what you're working on. I'm here to help you truly master this material, but I can't write out the finished assignment or lab report for you to submit. \n\nHow about we break down the first tricky formula together, or I can provide an outline to guide your thinking? You've got this!`;
    return {
      text,
      provider: 'simulator',
      model: 'simulated-mentor-v1',
    };
  }

  // 4. Default Conversational Simulation
  const lowerUser = lastUserMsg.toLowerCase();
  let text = `That's a thoughtful question to explore. When thinking about ${lastUserMsg.trim().slice(0, 40)}..., what aspect stands out most to you?`;

  // Companion Teacher Lesson Mode
  if (systemPrompt.includes('teacher') || systemPrompt.includes('lesson') || lowerUser.includes('teach me') || lowerUser.includes('ready to learn') || lowerUser.includes('starting our study session')) {
    let topicName = "this concept";
    const topicMatch = lastUserMsg.match(/(?:learn|on|about)\s+["']?([^—\n\?"]+)["']?/i) || systemPrompt.match(/topic\s+"([^"]+)"/i);
    if (topicMatch) topicName = topicMatch[1].trim();

    text = `Welcome to our study session on ${topicName}! 🌿 I'm your learning companion and teacher for this topic.

The best way to master this is to break it down into intuitive steps. We'll start with the foundational definitions, work through an example together, and then test our understanding.

To get started: how familiar do you already feel with ${topicName}, or would you like me to walk through the first core rule?`;
    return {
      text,
      provider: 'simulator',
      model: 'simulated-teacher-v1',
    };
  }

  if (['hello', 'hi ', 'hey', 'greetings', 'morning'].some(g => lowerUser.includes(g))) {
    text = "Hello! 🌿 Great to see you in your study space today. What subject or concept are you focusing on right now?";
  } else if (lowerUser.includes('momentum')) {
    text = "Momentum is essentially 'mass in motion' (p = m × v). It tells us how hard it is to stop a moving object. Think of a heavy train moving at 10 mph versus a light scooter at the same speed—which one requires more force to bring to a stop?";
  } else if (['physics', 'velocity', 'force', 'energy', 'formula'].some(w => lowerUser.includes(w))) {
    text = "Physics connects equations directly to real-world movement! Which specific concept or problem are you exploring right now? Let's take it one step at a time.";
  } else if (['math', 'calculus', 'algebra', 'equation', 'derivative'].some(w => lowerUser.includes(w))) {
    text = "Math is all about recognizing patterns and applying consistent rules. Where in the problem does it start feeling tricky? Let's isolate that step together.";
  } else if (['revision', 'notebook', 'notes', 'pointer', 'summary'].some(w => lowerUser.includes(w))) {
    text = "Active recall and spaced revision make a huge difference in long-term memory! Would you like to review the key pointers from your recent study session, or test yourself on the main definitions?";
  } else if (['anxious', 'stress', 'worried', 'hard', 'stuck', 'overwhelmed', 'tired'].some(w => lowerUser.includes(w))) {
    text = "Take a steady breath—it's completely natural to feel challenged when tackling difficult topics. You don't have to master it all in one sitting. What is one small piece we can clear up together right now?";
  }

  return {
    text,
    provider: 'simulator',
    model: 'simulated-companion-v1',
  };
}
