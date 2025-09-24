// src/app/api/analyze-image/route.q    

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import OpenAI from 'openai'

// Configure OpenAI
function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY
  
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY not found in environment')
  }
  
  return new OpenAI({
    apiKey: apiKey,
  })
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 Starting image analysis...')
    
    // Handle FormData (file upload) instead of JSON
    const formData = await request.formData()
    const imageFile = formData.get('image') as File
    
    if (!imageFile) {
      return NextResponse.json(
        { error: 'Image file is required' },
        { status: 400 }
      )
    }
    
    console.log('🖼️ Analyzing image file:', imageFile.name, imageFile.size)
    console.log('🔍 Original MIME type:', imageFile.type)
    
    // Convert file to base64 for OpenAI
    const arrayBuffer = await imageFile.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const base64 = buffer.toString('base64')
    
    // Fix MIME type for OpenAI compatibility (.jpg -> .jpeg)
    let mimeType = imageFile.type
    if (mimeType === 'image/jpg') {
      mimeType = 'image/jpeg'
    }
    // Also handle case where browser detects .jpg as application/octet-stream
    if (imageFile.name.toLowerCase().endsWith('.jpg') || imageFile.name.toLowerCase().endsWith('.jpeg')) {
      mimeType = 'image/jpeg'
    }
    
    console.log('🔧 Final MIME type:', mimeType)
    const imageUrl = `data:${mimeType};base64,${base64}`
    
    // Get authenticated user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    // Analyze image with OpenAI
    console.log('🤖 Calling OpenAI for analysis...')
    
    const openai = getOpenAIClient()
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are an expert creative director specializing in AI image transformations and video transitions.

CONTEXT: You'll analyze an image that will be transformed using Seedream V4 (image-to-image AI model) to create a destination image for video generation.

TASK: Create exactly 3 transformation suggestions that are:
1. TECHNICALLY VIABLE for AI image generation (avoid impossible physics, complex multi-step changes)
2. VISUALLY DRAMATIC yet achievable (lighting changes, style transfers, environment shifts work well)
3. DIVERSE in approach (one realistic, one stylistic, one fantastical)

OPTIMIZATION RULES:
- Focus on SINGLE major transformation (not multiple simultaneous changes)
- Emphasize lighting, atmosphere, and mood changes (AI excels at these)
- Include specific visual elements: colors, textures, lighting direction
- Avoid complex object manipulation or fine details
- Consider the original composition and work WITH it, not against it

RETURN FORMAT: Return your response as a JSON object with this exact structure: {"suggestions": ["suggestion1", "suggestion2", "suggestion3"]}

EXAMPLES OF GOOD SUGGESTIONS:
- "Transform into a dramatic noir scene with stark black and white contrast and moody shadows"
- "Shift to a vibrant cyberpunk aesthetic with neon purple and blue lighting effects"
- "Convert to a dreamy watercolor painting style with soft pastel tones and ethereal atmosphere"`
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Analyze this image and suggest 3 creative transformations for a video transition:'
            },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl
              }
            }
          ]
        }
      ],
      response_format: { type: 'json_object' }
    })

    const jsonResponse = response.choices[0]?.message?.content
    if (!jsonResponse) {
      throw new Error('Empty response from OpenAI')
    }

    console.log('🔍 Raw OpenAI response:', jsonResponse)
    
    let suggestions: string[] = []
    
    try {
      const parsedResponse = JSON.parse(jsonResponse)
      console.log('📦 Parsed response:', parsedResponse)
      
      // Try different possible structures
      if (Array.isArray(parsedResponse)) {
        suggestions = parsedResponse
      } else if (parsedResponse.suggestions && Array.isArray(parsedResponse.suggestions)) {
        suggestions = parsedResponse.suggestions
      } else if (typeof parsedResponse === 'object') {
        // If it's an object, get values that are strings
        const values = Object.values(parsedResponse)
        suggestions = values.filter((v): v is string => typeof v === 'string')
      }
      
      // If we still don't have valid suggestions, try split by patterns
      if (suggestions.length === 0 && typeof jsonResponse === 'string') {
        // Try to find patterns like "1.", "2.", "3." or line breaks
        const lines = jsonResponse
          .split(/\d+\.|[\n\r]+|(?=Transform)|(?=Convert)|(?=Place)|(?=Shift)|(?=Morph)/)
          .map(line => line.trim())
          .filter(line => line.length > 10) // Filter very small lines
          
        suggestions = lines.slice(0, 3)
      }
      
    } catch (parseError) {
      console.error('❌ Error parsing JSON:', parseError)
    }

    if (!Array.isArray(suggestions) || suggestions.length === 0) {
      console.warn('⚠️ Invalid OpenAI response, using fallback')
      suggestions = [
        'Transform into a cyberpunk warrior in neon-lit cityscape',
        'Convert to watercolor painting with soft pastel colors',
        'Place in magical forest with glowing particles'
      ]
    }

    console.log('✅ AI suggestions generated:', suggestions.length)
    
    // Step 2: Get detailed image analysis with OpenAI
    console.log('🎨 Getting detailed image analysis...')
    const detailAnalysisResponse = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are an expert image analyst. Analyze the image and provide detailed information about it.

Return your response as a JSON object with this exact structure:
{
  "productType": "Brief description of what's in the image (e.g., 'Person', 'Car', 'Building', 'Landscape')",
  "dominantColors": ["#hex1", "#hex2", "#hex3", "#hex4"],
  "style": "Visual style description (e.g., 'Modern photography', 'Vintage illustration', 'Digital art')",
  "mood": "Emotional tone (e.g., 'Professional and clean', 'Warm and inviting', 'Dynamic and energetic')"
}`
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Analyze this image and provide detailed information about its content, colors, style, and mood:'
            },
            {
              type: 'image_url',
              image_url: { url: imageUrl }
            }
          ]
        }
      ],
      response_format: { type: 'json_object' }
    })

    // Parse detailed analysis
    const defaultAnalysis = {
      productType: 'Unknown Object',
      dominantColors: ['#333333', '#666666', '#999999', '#CCCCCC'],
      style: 'Standard Photography',
      mood: 'Neutral'
    }
    
    const imageAnalysis = { ...defaultAnalysis }
    
    try {
      const parsedAnalysis = JSON.parse(detailAnalysisResponse.choices[0]?.message?.content || '{}')
      if (parsedAnalysis.productType) imageAnalysis.productType = parsedAnalysis.productType
      if (parsedAnalysis.dominantColors) imageAnalysis.dominantColors = parsedAnalysis.dominantColors
      if (parsedAnalysis.style) imageAnalysis.style = parsedAnalysis.style
      if (parsedAnalysis.mood) imageAnalysis.mood = parsedAnalysis.mood
    } catch {
      console.warn('⚠️ Could not parse detailed analysis, using defaults')
    }
    
    // Create analysis object compatible with frontend
    const analysis = {
      ...imageAnalysis,
      suggestedScenarios: suggestions.slice(0, 3).map((suggestion, index) => ({
        id: `ai_suggestion_${index + 1}`,
        name: `AI Suggestion ${index + 1}`,
        description: suggestion,
        prompt: suggestion
      })),
      rawSuggestions: suggestions.slice(0, 3)
    }
    
    console.log('✅ Analysis completed successfully')
    
    // Return success response
    return NextResponse.json({
      success: true,
      analysis
    })
    
  } catch (error) {
    console.error('❌ Error analyzing image:', error)
    
    return NextResponse.json(
      { 
        error: 'Failed to analyze image',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Allow GET for testing
export async function GET() {
  return NextResponse.json({
    message: 'Image Analysis API',
    endpoint: 'POST /api/analyze-image',
    body: {
      image: 'File (required) - uploaded as FormData'
    }
  })
}
