export const handler = async (event) => {
  try {
    const requestBody =
      typeof event.body === 'string' ? JSON.parse(event.body || '{}') : event.body || {};

    const prompt = typeof requestBody.prompt === 'string' ? requestBody.prompt.trim() : '';

    if (!prompt) {
      return {
        statusCode: 400,
        body: 'Le prompt est obligatoire.',
      };
    }

    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        body: 'OPENROUTER_API_KEY n est pas configuree.',
      };
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'google/gemma-4-26b-a4b-it:free',
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Erreur OpenRouter:', data);
      return {
        statusCode: 502,
        body: 'Erreur pendant l appel a OpenRouter.',
      };
    }

    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
      return {
        statusCode: 502,
        body: 'Aucune reponse IA recue.',
      };
    }

    return {
      statusCode: 200,
      body: content,
    };
  } catch (error) {
    console.error('Erreur Lambda:', error);
    return {
      statusCode: 500,
      body: 'Erreur interne de la fonction Lambda.',
    };
  }
};
