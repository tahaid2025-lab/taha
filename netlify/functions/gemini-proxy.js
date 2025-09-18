const { GoogleGenerativeAI } = require('@google/generative-ai');

exports.handler = async (event, context) => {
  const { TAHA_API } = process.env;

  if (!TAHA_API) {
    console.error('Environment variable TAHA_API is not set.');
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'TAHA_API is not set in environment variables. Please check your Netlify settings.' }),
    };
  }

  const genAI = new GoogleGenerativeAI(TAHA_API);
  const body = JSON.parse(event.body);
  const { type, prompt, imageData, imageMimeType } = body;

  let modelName;
  let parts = [];

  try {
    switch (type) {
      case 'textToImage':
      case 'imageToStyle':
      case 'funCanvas':
        modelName = 'gemini-2.5-flash-image-preview';
        parts.push({ text: prompt });
        if (imageData) {
          parts.push({ inlineData: { mimeType: imageMimeType, data: imageData } });
        }
        
        const imageResult = await genAI.getGenerativeModel({ model: modelName }).generateContent({
          contents: [{ parts: parts }],
          generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
        });
        
        const base64Data = imageResult.response?.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;

        if (!base64Data) {
            console.error('Image generation failed: No base64 data received.');
            return {
                statusCode: 500,
                body: JSON.stringify({ error: 'Image generation failed. No data received from API.' }),
            };
        }

        return {
          statusCode: 200,
          body: JSON.stringify({ base64Data }),
        };

      case 'chat':
        modelName = 'gemini-2.5-flash-preview-05-20';
        parts.push({ text: prompt });
        if (imageData) {
          parts.push({ inlineData: { mimeType: imageMimeType, data: imageData } });
        }
        
        const chatResult = await genAI.getGenerativeModel({ model: modelName }).generateContent({
          contents: [{ parts: parts }]
        });
        
        const textResponse = chatResult.response?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!textResponse) {
            console.error('Chat generation failed: No text response received.');
            return {
                statusCode: 500,
                body: JSON.stringify({ error: 'Chat response failed. No text received from API.' }),
            };
        }

        return {
          statusCode: 200,
          body: JSON.stringify({ text: textResponse }),
        };

      default:
        console.error(`Invalid request type: ${type}`);
        return {
          statusCode: 400,
          body: JSON.stringify({ error: 'Invalid request type.' }),
        };
    }
  } catch (error) {
    console.error('API call failed:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: `An error occurred while calling the API: ${error.message}` }),
    };
  }
};
