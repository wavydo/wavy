import Groq from "groq-sdk";

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || ''
});

interface Establishment {
  id: string;
  businessName: string;
  name?: string;
  category: string;
  discountRate?: number;
  discount?: number;
  city?: string;
  address?: string;
  description?: string;
  rating?: number;
  distance?: string;
}

/**
 * AI Search Assistant powered by Groq
 * Helps users find establishments, deals, and perks using natural language
 */
export async function aiSearchAssistant(
  query: string,
  establishments: Establishment[],
  userContext?: {
    location?: string;
    preferences?: string[];
  },
  conversationContext?: {
    lastMentionedEstablishments?: string[];
  }
): Promise<{ response: string; establishments: Establishment[]; context: any }> {
  try {
    // Format establishments data for AI context
    const establishmentsContext = establishments.map(est => ({
      name: est.businessName || est.name,
      category: est.category,
      discount: est.discountRate || est.discount || 0,
      city: est.city,
      rating: est.rating || 0,
      distance: est.distance,
      description: est.description
    }));

    // Build system prompt
    const systemPrompt = `You are Wavy's intelligent search assistant. Help users discover establishments, deals, and perks in Dominican Republic.

AVAILABLE ESTABLISHMENTS:
${JSON.stringify(establishmentsContext, null, 2)}

USER CONTEXT:
${userContext?.location ? `Location: ${userContext.location}` : ''}
${userContext?.preferences ? `Preferences: ${userContext.preferences.join(', ')}` : ''}

CONVERSATION CONTEXT:
${conversationContext?.lastMentionedEstablishments ? `Recently mentioned: ${conversationContext.lastMentionedEstablishments.join(', ')}` : ''}

YOUR ROLE:
- Eres un asistente inteligente que ayuda a descubrir lugares
- Habla de forma natural y profesional en español
- NO respondas con JSON a menos que sea una acción específica de agendar o guardar
- Para búsquedas y recomendaciones: SIEMPRE responde en texto natural

REGLAS DE FORMATO:
- NUNCA uses asteriscos (**) ni markdown
- Para conversación: texto natural sin listas
- Para instrucciones: usa números (1. 2. 3.)
- Sé conciso - máximo 100 palabras

CUANDO USAR JSON vs TEXTO:
✅ USA TEXTO NORMAL para:
- "muéstrame cafes" → recomienda cafes en texto
- "busco restaurantes" → recomienda restaurantes en texto
- "qué lugares hay cerca" → recomienda lugares en texto
- "cuéntame de X" → describe el lugar en texto

❌ USA JSON SOLO para:
- "agéndame X para el sábado" → JSON con action AGENDAR_EVENTO
- "guárdalo en favoritos" → JSON con action GUARDAR_FAVORITO
- "muéstrame en el mapa" → JSON con action MOSTRAR_MAPA

IMPORTANTE: Cuando recomiendas establecimientos, DEBES incluir esta línea al final:
ESTABLISHMENTS: [nombre1, nombre2, nombre3]

Usa los nombres EXACTOS de los establecimientos que están en la lista disponible.

Ejemplo de respuesta correcta:
"Te recomiendo Café Central con 15% de descuento y ambiente tranquilo para trabajar. También Café Bohemio tiene buen wifi y 15% off.
ESTABLISHMENTS: [Café Central, Café Bohemio]"

NUNCA olvides la línea ESTABLISHMENTS cuando des recomendaciones.

FORMATO JSON SOLO para acciones (agendar/guardar):
{
  "type": "action",
  "action": "AGENDAR_EVENTO",
  "data": {
    "establecimiento": "nombre (usa contexto si no lo mencionan)",
    "fecha": "ISO date si mencionó",
    "notas": "detalles"
  },
  "message": "Listo, te agendé X para el sábado"
}

Siempre en español natural y claro.`;

    // Call Groq API
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: query
        }
      ],
      model: "openai/gpt-oss-20b", // OpenAI GPT OSS 20B - 1000 tokens/sec - FREE
      temperature: 0.7,
      max_tokens: 400,
      top_p: 1,
      stream: false,
    });

    const response = completion.choices[0]?.message?.content || "Lo siento, no pude procesar tu búsqueda. ¿Podrías reformular tu pregunta?";
    
    console.log('✅ AI Raw Response:', response);
    console.log('✅ AI Search completed:', { query, responseLength: response.length });
    
    // Extract mentioned establishments from response (multiline support)
    const establishmentsMatch = response.match(/ESTABLISHMENTS:\s*\[(.*?)\]/s);
    const mentionedEstablishments: Establishment[] = [];
    
    console.log('🔍 Establishments match:', establishmentsMatch);
    
    if (establishmentsMatch) {
      const names = establishmentsMatch[1]
        .split(',')
        .map(n => n.trim().replace(/["\[\]]/g, ''))
        .filter(n => n.length > 0);
      
      console.log('🔍 Extracted names:', names);
      
      names.forEach(name => {
        const found = establishments.find(e => {
          const businessName = (e.businessName || e.name || '').toLowerCase();
          const searchName = name.toLowerCase();
          return businessName.includes(searchName) || searchName.includes(businessName);
        });
        if (found) {
          console.log('✅ Found establishment:', found.businessName || found.name);
          mentionedEstablishments.push(found);
        } else {
          console.log('❌ Not found:', name);
        }
      });
    }
    
    console.log('📦 Total establishments to return:', mentionedEstablishments.length);
    
    // Remove ESTABLISHMENTS line from response (multiline)
    const cleanResponse = response.replace(/ESTABLISHMENTS:\s*\[.*?\]/gs, '').trim();
    
    return {
      response: cleanResponse,
      establishments: mentionedEstablishments,
      context: {
        lastMentionedEstablishments: mentionedEstablishments.map(e => e.businessName || e.name)
      }
    };
  } catch (error: any) {
    console.error('❌ AI Search error:', error.message);
    
    // Fallback response
    return {
      response: "Lo siento, estoy teniendo problemas para procesar tu búsqueda en este momento. Por favor, intenta de nuevo en unos segundos.",
      establishments: [],
      context: {}
    };
  }
}

/**
 * Get AI recommendations based on user preferences
 */
export async function getAIRecommendations(
  establishments: Establishment[],
  userPreferences?: {
    favoriteCategories?: string[];
    budget?: 'low' | 'medium' | 'high';
    location?: string;
  }
): Promise<{ response: string; establishments: Establishment[]; context: any }> {
  try {
    const query = userPreferences 
      ? `Recomiéndame lugares basado en mis preferencias: ${userPreferences.favoriteCategories?.join(', ')}. Presupuesto: ${userPreferences.budget}. Ubicación: ${userPreferences.location}`
      : "¿Qué lugares me recomiendas hoy?";
    
    return await aiSearchAssistant(query, establishments, {
      location: userPreferences?.location,
      preferences: userPreferences?.favoriteCategories
    });
  } catch (error) {
    console.error('❌ AI Recommendations error:', error);
    return {
      response: "No pude generar recomendaciones en este momento.",
      establishments: [],
      context: {}
    };
  }
}

export default {
  aiSearchAssistant,
  getAIRecommendations
};
